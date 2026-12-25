import type { DTO } from "./api/client";

type RuleCode = DTO<"CodigoRecusa">;

/** Illustrative notes: 2% simple discount per 30 days, ANTECIPE FIDC rules. */
export type SceneNote = {
  type: string;
  days: number;
  nominal: string;
  net?: string;
  refusal?: RuleCode;
};
export const sceneNotes: SceneNote[] = [
  { type: "Duplicata", days: 30, nominal: "10000.00", net: "9800.00" },
  { type: "Duplicata", days: 45, nominal: "80.00", refusal: "VALOR_MINIMO" },
  { type: "Duplicata", days: 90, nominal: "12000.00", net: "11280.00" },
  { type: "Duplicata", days: 210, nominal: "7200.00", refusal: "PRAZO_MAXIMO" },
  { type: "Duplicata", days: 60, nominal: "4500.00", net: "4320.00" },
  { type: "Cheque", days: 30, nominal: "3000.00", refusal: "TIPO_RECEBIVEL" },
  { type: "Duplicata", days: 45, nominal: "2400.00", net: "2328.00" },
];
export const sceneChecks: { label: string; codes: RuleCode[] }[] = [
  { label: "Sacado", codes: ["CNPJ_SACADO_VALIDO"] },
  { label: "Tipo", codes: ["TIPO_RECEBIVEL"] },
  { label: "Valor", codes: ["VALOR_MINIMO"] },
  { label: "Prazo", codes: ["PRAZO_MAXIMO"] },
  { label: "Concentração", codes: ["CONCENTRACAO_MAXIMA_SACADO"] },
];

export const steps = [
  {
    title: "Importe os arquivos",
    text: "Envie o estoque de recebíveis em CSV ou Excel. Se a conexão cair, você retoma o envio dos arquivos que faltam.",
  },
  {
    title: "Aplique as regras de cada fundo",
    text: "Cada fundo tem seus próprios critérios e sua própria taxa. O Antecipe identifica o fundo de cada nota e aplica as regras dele.",
  },
  {
    title: "Entenda cada decisão",
    text: "Cada nota analisada sai aprovada ou recusada. Na recusa, o motivo aparece por escrito e, quando há um limite, mostra o que foi encontrado.",
  },
  {
    title: "Veja quanto a empresa recebe",
    text: "O desconto e o valor líquido são calculados nota a nota. O painel reúne o total, os vencimentos e a divisão por fundo.",
  },
];

export const audiences = [
  {
    key: "gestoras",
    label: "Para gestoras",
    title: "Critérios do fundo, aplicados do mesmo jeito em toda nota.",
    items: [
      ["tune", "Regras por fundo", "Ative critérios e ajuste limites e taxa."],
      [
        "history",
        "Versões preservadas",
        "Mudar uma regra não altera as decisões já tomadas.",
      ],
      [
        "rule",
        "Pendências à vista",
        "Fundos sem regras e sacados sem cadastro são apontados para correção.",
      ],
      [
        "inventory_2",
        "Histórico de lotes",
        "Consulte cada importação e filtre seus resultados.",
      ],
    ],
    to: "/fundos",
    action: "Ver fundos e regras",
  },
  {
    key: "cedentes",
    label: "Para cedentes",
    title: "Saiba quanto vai receber e por que uma nota ficou de fora.",
    items: [
      [
        "payments",
        "Valor a receber",
        "Total líquido e desconto das notas aprovadas.",
      ],
      [
        "help_outline",
        "Motivos de recusa",
        "Veja o que mais pesa e o detalhe de cada nota.",
      ],
      [
        "event",
        "Próximos vencimentos",
        "Notas aprovadas organizadas por mês de vencimento.",
      ],
      [
        "donut_large",
        "Concentração por sacado",
        "Descubra de quais clientes seu resultado depende.",
      ],
    ],
    to: "/painel",
    action: "Abrir painel do cedente",
  },
] as const;

export type Rule = {
  code: RuleCode;
  name: string;
  icon: string;
  text: string;
  pass: string;
  fail: string;
};
export const rules: Rule[] = [
  {
    code: "CNPJ_SACADO_VALIDO",
    name: "CNPJ do sacado",
    icon: "badge",
    text: "Confere se o CNPJ de quem vai pagar a nota é válido, incluindo os dígitos verificadores.",
    pass: "CNPJ com dígitos corretos",
    fail: "CNPJ com um dígito trocado",
  },
  {
    code: "SITUACAO_CADASTRAL_SACADO",
    name: "Situação cadastral",
    icon: "domain_verification",
    text: "Compara a situação do sacado no cadastro com as situações que o fundo aceita.",
    pass: "Sacado com situação ATIVA",
    fail: "Sacado com situação BAIXADA",
  },
  {
    code: "TIPO_RECEBIVEL",
    name: "Tipo de recebível",
    icon: "description",
    text: "Aceita somente os tipos de título escolhidos pelo fundo.",
    pass: "Duplicata, em fundo que aceita duplicatas",
    fail: "Cheque, no mesmo fundo",
  },
  {
    code: "VALOR_MINIMO",
    name: "Valor mínimo",
    icon: "payments",
    text: "Recusa notas com valor nominal abaixo do mínimo do fundo.",
    pass: "Nota de R$ 100,00 com mínimo de R$ 100,00",
    fail: "Nota de R$ 80,00 com o mesmo mínimo",
  },
  {
    code: "NAO_VENCIDA",
    name: "Nota a vencer",
    icon: "event_available",
    text: "Exige que o vencimento seja posterior à data de aquisição.",
    pass: "Vence 30 dias depois da aquisição",
    fail: "Vence no mesmo dia da aquisição",
  },
  {
    code: "PRAZO_MINIMO",
    name: "Prazo mínimo",
    icon: "hourglass_bottom",
    text: "Recusa notas que vencem cedo demais para o fundo.",
    pass: "45 dias, com mínimo de 30",
    fail: "12 dias, com o mesmo mínimo",
  },
  {
    code: "PRAZO_MAXIMO",
    name: "Prazo máximo",
    icon: "hourglass_top",
    text: "Limita quantos dias o fundo aceita esperar pelo pagamento.",
    pass: "180 dias, com máximo de 180",
    fail: "210 dias, com o mesmo máximo",
  },
  {
    code: "CONCENTRACAO_MAXIMA_SACADO",
    name: "Concentração por sacado",
    icon: "pie_chart",
    text: "Limita a parte do patrimônio do fundo exposta a um mesmo grupo pagador, reunido pela raiz do CNPJ.",
    pass: "Grupo chega a 8% do patrimônio, com limite de 10%",
    fail: "A nota levaria o grupo a 11%",
  },
  {
    code: "CONCENTRACAO_MAXIMA_CEDENTE",
    name: "Concentração por cedente",
    icon: "storefront",
    text: "Limita a parte do patrimônio do fundo que vem de uma mesma empresa.",
    pass: "Empresa chega a 6% do patrimônio, com limite de 8%",
    fail: "A nota levaria a empresa a 9%",
  },
  {
    code: "NOTA_DUPLICADA",
    name: "Nota duplicada",
    icon: "content_copy",
    text: "Impede que uma nota já aprovada seja aprovada de novo. Esta regra está sempre ativa.",
    pass: "Primeira vez que a nota é aprovada",
    fail: "Nota já aprovada em outro lote",
  },
];

export const trust = [
  [
    "Decisão rastreável",
    "Cada recusa guarda o motivo e, quando a regra tem um limite, o valor encontrado.",
  ],
  [
    "Regras versionadas",
    "O lote usa a versão das regras em vigor quando a análise começa.",
  ],
  [
    "Retomada segura",
    "Se o processamento parar, ele continua sem perder as decisões já gravadas.",
  ],
  [
    "Cálculo decimal",
    "Valores financeiros não passam por arredondamento de ponto flutuante.",
  ],
];
