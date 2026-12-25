"""Expose the normalized seller of each result, so a seller's notes are found by index."""

from alembic import op

revision = "0003"
down_revision = "0002"


def upgrade():
    # Same formatting removal as domain.entities.normalize_document. A generated
    # column also fills existing rows; it rewrites the table under an exclusive lock.
    op.execute(
        "ALTER TABLE results ADD COLUMN seller text GENERATED ALWAYS AS "
        "(translate(payload->'dados_originais'->>'DOC_CEDENTE', './- ', '')) STORED"
    )
    op.execute("CREATE INDEX results_seller ON results(lot_id, seller, fund_id)")


def downgrade():
    op.execute("DROP INDEX results_seller")
    op.execute("ALTER TABLE results DROP COLUMN seller")
