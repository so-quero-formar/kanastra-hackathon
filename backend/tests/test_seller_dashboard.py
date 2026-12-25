from decimal import Decimal
from uuid import uuid4

import pytest
from sqlalchemy import text

from antecipe.adapters.contract import validator
from antecipe.adapters.migrations import migrate
from antecipe.adapters.worker import Worker
from test_t11_readers import values
from test_t13_worker import prepare

SELLER, OTHER = "10062050000157", "46452302000100"
PENDING_FUND = "01392689000100"


def note(number, seller=SELLER, nominal="10000,00", due="31/10/2026", kind="Duplicata", fund=None):
    row = values()
    row[2], row[3] = ("Alfa Têxtil", "10.062.050/0001-57") if seller == SELLER else ("Beta 100%", seller)
    row[6], row[7], row[8], row[9] = number, kind, nominal, due
    if fund:
        row[0], row[1] = "Fundo pendente", fund
    return row


@pytest.fixture
def lot(db, tmp_path):
    rows = [
        # Large notes from the other seller raise the fund's PL above the debtor limit.
        *[note(f"big{i}", OTHER, "200000,00", kind="Cheque") for i in range(3)],
        note("ok1"),
        note("ok2", nominal="5000,00", due="15/01/2027"),
        note("kind", kind="Cheque"),
        note("two", nominal="50,00", kind="Cheque"),
        note("huge", nominal="90000,00"),
        note("waiting", nominal="700,00", fund=PENDING_FUND),
        note("bad", nominal="300,00", due="31/02/2026"),
        note("other", OTHER, "1000,00"),
        note("odd", "123", "40,00"),
    ]
    store, lid, _ = prepare(db, tmp_path, rows)
    Worker(db, batch_size=4).run_once()
    return lid


def get(client, path, schema=None, status=200, **params):
    response = client.get("/api/v1" + path, params=params)
    assert response.status_code == status, response.text
    if schema:
        validator(schema).validate(response.json())
    return response.json()


def panel(client, lid, document=SELLER, **params):
    return get(client, f"/lotes/{lid}/cedentes/{document}/painel", "PainelCedenteResponse", **params)


def notes(client, lid, document=SELLER, **params):
    return get(client, f"/lotes/{lid}/cedentes/{document}/notas", "NotasCedentePageResponse", **params)


def numbers(page):
    return [n["dados_originais"]["NU_DOCUMENTO"] for n in page["itens"]]


def test_panel_shows_only_the_seller_and_separates_waiting_from_invalid(client, lot):
    body = panel(client, lot)
    summary = body["resumo"]
    assert body["cedente"] == {"documento": SELLER, "nome": "Alfa Têxtil", "notas": 7}
    assert summary["aprovadas"] == {"quantidade": 2, "nominal": "15000.00"}
    assert summary["recusadas"] == {"quantidade": 3, "nominal": "100050.00"}
    assert summary["aguardando_regras"] == {"quantidade": 1, "nominal": "700.00"}
    assert summary["dados_invalidos"] == {"quantidade": 1, "nominal": "300.00"}
    assert summary["enviadas"] == {"quantidade": 7, "nominal": "116050.00"}
    assert summary["taxa_aprovacao"] == "40.00"
    assert summary["definitivo"] is False and body["lote_status"] == "BLOQUEADO"
    approved = notes(client, lot, situacao="APROVADA")["itens"]
    assert Decimal(summary["total_liquido"]) == sum(Decimal(n["valor_liquido"]) for n in approved)
    assert Decimal(summary["total_desconto"]) == sum(Decimal(n["desconto"]) for n in approved)


def test_reasons_months_and_debtors(client, lot):
    body = panel(client, lot)
    reasons = {r["codigo"]: r for r in body["motivos"]}
    assert {k: r["quantidade"] for k, r in reasons.items()} == {
        "CONCENTRACAO_MAXIMA_SACADO": 1,
        "TIPO_RECEBIVEL": 2,
        "VALOR_MINIMO": 1,
    }
    assert body["motivos"][0]["codigo"] == "CONCENTRACAO_MAXIMA_SACADO"
    assert reasons["TIPO_RECEBIVEL"]["nominal"] == "10050.00"
    assert [(m["mes"], m["quantidade"], m["percentual_aprovado"]) for m in body["vencimentos"]] == [
        ("2026-10", 1, "66.67"),
        ("2026-11", 0, "0.00"),
        ("2026-12", 0, "0.00"),
        ("2027-01", 1, "33.33"),
    ]
    [debtor] = body["sacados"]
    assert debtor["raiz_cnpj"] == "22144961" and body["total_sacados"] == 1
    assert debtor["enviadas"]["quantidade"] == 7 and debtor["percentual_aprovado"] == "100.00"
    assert debtor["recusadas_concentracao"] == {"quantidade": 1, "nominal": "90000.00"}


def test_fund_filter_keeps_the_fund_list(client, lot):
    full = panel(client, lot)
    waiting = next(f for f in full["fundos"] if f["fundo"]["cnpj"] == PENDING_FUND)
    assert waiting["taxa_aprovacao"] is None and waiting["aguardando_regras"]["quantidade"] == 1
    filtered = panel(client, lot, fundo_id=waiting["fundo"]["id"])
    assert filtered["fundos"] == full["fundos"]
    assert filtered["resumo"]["enviadas"]["quantidade"] == 1
    assert filtered["motivos"] == filtered["vencimentos"] == []
    assert numbers(notes(client, lot, fundo_id=waiting["fundo"]["id"])) == ["waiting"]


def test_notes_filters_and_cursor(client, lot):
    assert numbers(notes(client, lot, situacao="AGUARDANDO_REGRAS")) == ["waiting"]
    assert numbers(notes(client, lot, situacao="DADOS_INVALIDOS")) == ["bad"]
    assert numbers(notes(client, lot, motivo="TIPO_RECEBIVEL")) == ["kind", "two"]
    collected, cursor = [], {}
    while True:
        page = notes(client, lot, limit=3, **cursor)
        collected += numbers(page)
        if not page["proximo_cursor"]:
            break
        cursor = {"cursor": page["proximo_cursor"]}
    assert collected == ["ok1", "ok2", "kind", "two", "huge", "waiting", "bad"]
    path = f"/lotes/{lot}/cedentes/{SELLER}/notas"
    first = notes(client, lot, limit=3)["proximo_cursor"]
    get(client, f"/lotes/{lot}/cedentes/{OTHER}/notas", "ErroResponse", 400, limit=3, cursor=first)
    get(client, path, "ErroResponse", 422, situacao="APROVADA", motivo="TIPO_RECEBIVEL")


def test_seller_list_search_and_reconciliation(client, lot):
    path = f"/lotes/{lot}/cedentes"
    page = get(client, path, "CedentesPageResponse")
    assert [(s["documento"], s["notas"]) for s in page["itens"]] == [(SELLER, 7), (OTHER, 4)]
    for search, expected in [("alfa", [SELLER]), ("46.452.302", [OTHER]), ("100%", [OTHER]), ("_", [])]:
        found = get(client, path, "CedentesPageResponse", busca=search)
        assert [s["documento"] for s in found["itens"]] == expected
    first = get(client, path, limit=1)
    second = get(client, path, limit=1, cursor=first["proximo_cursor"])
    assert second["itens"][0]["documento"] == OTHER and second["proximo_cursor"] is None
    # Every note belongs to one seller, except the one whose document is not a CNPJ.
    panels = [panel(client, lot, s["documento"])["resumo"] for s in page["itens"]]
    lot_summary = get(client, f"/lotes/{lot}")["resumo"]
    assert sum(Decimal(p["total_liquido"]) for p in panels) == Decimal(lot_summary["total_liquido"])
    sent = sum(Decimal(p["enviadas"]["nominal"]) for p in panels)
    assert sent + Decimal("40.00") == Decimal(lot_summary["total_nominal"])


def test_missing_lot_seller_and_invalid_document(client, lot):
    missing = str(uuid4())
    get(client, f"/lotes/{missing}/cedentes", "ErroResponse", 404)
    get(client, f"/lotes/{missing}/cedentes/{SELLER}/painel", "ErroResponse", 404)
    for suffix in ["painel", "notas"]:
        get(client, f"/lotes/{lot}/cedentes/00000000000000/{suffix}", "ErroResponse", 404)
        get(client, f"/lotes/{lot}/cedentes/123/{suffix}", "ErroResponse", 422)


def test_migration_fills_existing_results(client, db, lot):
    before = panel(client, lot)
    with db.begin() as c:
        c.execute(text("DROP INDEX results_seller"))
        c.execute(text("ALTER TABLE results DROP COLUMN seller"))
        c.execute(text("UPDATE alembic_version SET version_num='0002'"))
    migrate(db)
    assert panel(client, lot) == before
