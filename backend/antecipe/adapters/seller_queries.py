"""Read-only view of one seller's notes inside a lot; every amount leaves as a decimal string."""

from decimal import Decimal, localcontext

from sqlalchemy import Text, cast, func, literal_column, or_, select, text, ColumnElement

from antecipe.adapters.schema import files, funds, lots, reasons, results
from antecipe.adapters.views import fund_dto, require
from antecipe.application.errors import AppError
from antecipe.domain.entities import normalize_document
from antecipe.domain.pricing import money

TOP_DEBTORS = 10
MAX_MONTH_GAP = 24

awaiting_rules = results.c.payload["erros_dados"].contains([{"codigo": "FUNDO_SEM_REGRAS"}])
SITUATIONS: dict[str, ColumnElement[bool]] = {
    "APROVADA": results.c.status == "APROVADO",
    "RECUSADA": results.c.status == "BARRADO",
    "AGUARDANDO_REGRAS": results.c.status.is_(None) & awaiting_rules,
    "DADOS_INVALIDOS": results.c.status.is_(None) & ~awaiting_rules,
}
GROUPS = {
    "APROVADA": "aprovadas",
    "RECUSADA": "recusadas",
    "AGUARDANDO_REGRAS": "aguardando_regras",
    "DADOS_INVALIDOS": "dados_invalidos",
}
VALID_CNPJ = "^[0-9]{14}$"


def original(field: str) -> ColumnElement:
    return results.c.payload["dados_originais"][field].astext


def group(count=0, nominal=None) -> dict:
    return {"quantidade": count, "nominal": money(nominal or Decimal(0))}


def percent(part, total) -> str | None:
    """Share for display; undefined without a positive total or with a negative part."""
    if not total or total <= 0 or part is None or part < 0:
        return None
    with localcontext() as ctx:
        ctx.prec = 38
        return money(Decimal(part) * 100 / Decimal(total))


def tally():
    """Count and nominal per situation, plus the priced totals of approved notes."""
    columns = []
    for name, condition in SITUATIONS.items():
        columns += [
            func.count().filter(condition).label(name + "_n"),
            func.sum(results.c.nominal).filter(condition).label(name + "_v"),
        ]
    return [
        func.count().label("n"),
        func.sum(results.c.nominal).label("v"),
        func.sum(results.c.discount).label("discount"),
        func.sum(results.c.net).label("net"),
        *columns,
    ]


def totals(row) -> dict:
    return {
        "enviadas": group(row["n"], row["v"]),
        **{key: group(row[name + "_n"], row[name + "_v"]) for name, key in GROUPS.items()},
        "total_desconto": money(row["discount"] or Decimal(0)),
        "total_liquido": money(row["net"] or Decimal(0)),
        "taxa_aprovacao": percent(row["APROVADA_n"], row["APROVADA_n"] + row["RECUSADA_n"]),
    }


def seller_page(queries, c, lot_id, q):
    require(c, lots, lot_id)
    grouped = (
        select(results.c.seller, func.count().label("notes"))
        .where(results.c.lot_id == lot_id, results.c.seller.regexp_match(VALID_CNPJ))
        .group_by(results.c.seller)
        .subquery()
    )
    name = (
        select(original("NOME_CEDENTE"))
        .where(results.c.lot_id == lot_id, results.c.seller == grouped.c.seller)
        .limit(1)
        .scalar_subquery()
    )
    sellers = select(
        grouped.c.seller, grouped.c.notes, func.coalesce(name, grouped.c.seller).label("name")
    ).subquery()
    query = select(sellers)
    if "busca" in q:
        search = q["busca"]
        condition: ColumnElement[bool] = sellers.c.name.icontains(search, autoescape=True)
        document = normalize_document(search)
        if document.isascii() and document.isdigit():
            condition = or_(condition, sellers.c.seller.startswith(document))
        query = query.where(condition)
    return queries.page(
        c,
        query,
        [sellers.c.name, sellers.c.seller],
        q,
        "listarCedentesLote" + lot_id,
        lambda r: {"documento": r["seller"], "nome": r["name"], "notas": r["notes"]},
    )


def find_seller(c, lot_id, document) -> dict:
    row = (
        c.execute(
            select(func.count().label("n"), func.min(original("NOME_CEDENTE")).label("name")).where(
                results.c.lot_id == lot_id, results.c.seller == document
            )
        )
        .mappings()
        .one()
    )
    if not row["n"]:
        raise AppError("RECURSO_NAO_ENCONTRADO", "Este cedente não tem notas processadas neste lote.", 404)
    return {"documento": document, "nome": row["name"] or document, "notas": row["n"]}


def due_months(c, scope, approved_total) -> list[dict]:
    month = func.left(results.c.payload["titulo"]["data_vencimento_original"].astext, 7).label("month")
    rows = c.execute(
        select(month, func.count(), func.sum(results.c.nominal))
        .where(scope, SITUATIONS["APROVADA"])
        .group_by(month)
        .order_by(month)
    ).all()
    output: list[dict] = []
    previous = None
    for label, count, nominal in rows:
        index = int(label[:4]) * 12 + int(label[5:]) - 1
        if previous is not None and index - previous <= MAX_MONTH_GAP:
            output.extend(month_dto(i, 0, Decimal(0), approved_total) for i in range(previous + 1, index))
        output.append(month_dto(index, count, nominal, approved_total))
        previous = index
    return output


def month_dto(index, count, nominal, approved_total) -> dict:
    return {
        "mes": f"{index // 12:04d}-{index % 12 + 1:02d}",
        **group(count, nominal),
        "percentual_aprovado": percent(nominal, approved_total),
    }


def top_debtors(c, scope, approved_total) -> tuple[list[dict], int]:
    document = func.translate(original("DOC_SACADO"), "./- ", "")
    root = func.left(document, 8).label("root")
    concentrated = (
        select(reasons.c.result_id)
        .where(reasons.c.result_id == results.c.id, reasons.c.code == "CONCENTRACAO_MAXIMA_SACADO")
        .exists()
    )
    # Materialize the flag per note: aggregates cannot filter on a correlated subquery portably.
    notes = (
        select(
            root,
            original("NOME_SACADO").label("name"),
            results.c.nominal,
            results.c.status,
            concentrated.label("concentrated"),
        )
        .where(scope, document.regexp_match(VALID_CNPJ))
        .subquery()
    )
    approved = notes.c.status == "APROVADO"
    rows = (
        c.execute(
            select(
                notes.c.root,
                func.min(notes.c.name).label("name"),
                func.count().label("n"),
                func.sum(notes.c.nominal).label("v"),
                func.count().filter(approved).label("an"),
                func.sum(notes.c.nominal).filter(approved).label("av"),
                func.count().filter(notes.c.concentrated).label("cn"),
                func.sum(notes.c.nominal).filter(notes.c.concentrated).label("cv"),
                func.count().over().label("debtors"),
            )
            .group_by(notes.c.root)
            .order_by(literal_column("v").desc(), notes.c.root)
            .limit(TOP_DEBTORS)
        )
        .mappings()
        .all()
    )
    return [
        {
            "raiz_cnpj": r["root"],
            "nome": r["name"] or r["root"],
            "enviadas": group(r["n"], r["v"]),
            "aprovadas": group(r["an"], r["av"]),
            "percentual_aprovado": percent(r["av"] or Decimal(0), approved_total),
            "recusadas_concentracao": group(r["cn"], r["cv"]),
        }
        for r in rows
    ], rows[0]["debtors"] if rows else 0


def seller_dashboard(c, lot_id, document, q):
    # One snapshot for every block, even while the worker is still committing.
    c.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ"))
    lot = require(c, lots, lot_id)
    seller = find_seller(c, lot_id, document)
    everything = (results.c.lot_id == lot_id) & (results.c.seller == document)
    fund_id = q.get("fundo_id")
    scope = everything & (results.c.fund_id == fund_id) if fund_id else everything
    summary = c.execute(select(*tally()).where(scope)).mappings().one()
    by_fund = c.execute(
        select(funds, *tally())
        .select_from(results.join(funds, results.c.fund_id == funds.c.id))
        .where(everything)
        .group_by(funds.c.id)
        .order_by(literal_column("v").desc(), funds.c.cnpj)
    ).mappings()
    refused = c.execute(
        select(reasons.c.code, func.count(), func.sum(results.c.nominal).label("v"))
        .join(results, reasons.c.result_id == results.c.id)
        .where(scope)
        .group_by(reasons.c.code)
        .order_by(literal_column("v").desc(), reasons.c.code)
    ).all()
    debtors, debtor_count = top_debtors(c, scope, summary["APROVADA_v"])
    return {
        "lote_id": lot["id"],
        "lote_nome": lot["name"],
        "lote_status": lot["status"],
        "cedente": seller,
        "fundo_id": fund_id,
        "resumo": {
            "definitivo": lot["status"] in ["CONCLUIDO", "CONCLUIDO_COM_ERROS"],
            **totals(summary),
        },
        "fundos": [{"fundo": fund_dto(r), **totals(r)} for r in by_fund],
        "motivos": [
            {
                "codigo": code,
                **group(count, nominal),
                "percentual_recusado": percent(nominal, summary["RECUSADA_v"]),
            }
            for code, count, nominal in refused
        ],
        "vencimentos": due_months(c, scope, summary["APROVADA_v"]),
        "sacados": debtors,
        "total_sacados": debtor_count,
    }


def seller_notes(queries, c, lot_id, document, q):
    if "motivo" in q and q.get("situacao", "RECUSADA") != "RECUSADA":
        raise AppError("VALIDACAO_REQUISICAO", "Filtros incompatíveis")
    require(c, lots, lot_id)
    find_seller(c, lot_id, document)
    query = (
        select(results.c.payload)
        .join(files, results.c.file_id == files.c.id)
        .where(results.c.lot_id == lot_id, results.c.seller == document)
    )
    if "fundo_id" in q:
        query = query.where(results.c.fund_id == q["fundo_id"])
    if "situacao" in q:
        query = query.where(SITUATIONS[q["situacao"]])
    if "motivo" in q:
        query = query.where(
            select(reasons.c.result_id)
            .where(reasons.c.result_id == results.c.id, reasons.c.code == q["motivo"])
            .exists()
        )
    return queries.page(
        c,
        query,
        [
            func.lpad(cast(files.c.position, Text), 3, "0"),
            func.lpad(cast(results.c.sequence, Text), 10, "0"),
        ],
        q,
        f"listarNotasCedente{lot_id}/{document}",
        lambda r: r["payload"],
    )
