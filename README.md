# Compras360JB — Suprimentos de obra pública

Sistema web de compras para construtoras de obras públicas: requisição no canteiro, trava pela planilha orçamentária da licitação (importada em .xlsx), cotação com portal do fornecedor e mapa comparativo (frete + DIFAL), aprovação por alçada, ordem de compra, recebimento pelo XML da NF-e, estoque, contas a pagar, contratos guarda-chuva, medições de empreiteiros e compliance de fornecedores.

- Versão: 1.7.0
- `index.html`: o sistema (login Google ou link por e-mail; dados no Supabase, tabelas `c360_*`).
- `portal.html`: portal do fornecedor (abre pelo link enviado na cotação, sem login).
- `receber.html`: conferência e recebimento da guia de transporte (link enviado ao recebedor).
- `verificar.html`: verificação pública da autenticidade de uma guia pelo código.
- `insumos.json`: catálogo padrão (planilha Relação de Insumos 2026, 573 itens).
- `modelo-planilha-orcamentaria.xlsx`: planilha modelo (Relação de Insumos + CÓDIGO, ETAPA DA OBRA, QUANTIDADE, PREÇO UNITÁRIO, VALOR TOTAL). É o padrão de todo o sistema: orçamento por obra, guia de transporte (tela, PDF e XLSX), entrada no Hub, estoque e exportações.
- Fora do domínio publicado (ex.: aberto como arquivo), roda em modo demonstração com dados no navegador.

## Backend (Supabase — projeto Araleo, tabelas separadas)
- `c360_membros`: quem tem acesso e o papel (admin, operador, aprovador, consulta).
- `c360_registros`: dados do sistema (um registro por obra, requisição, contrato etc.).
- `c360_convites`: convites de cotação do portal do fornecedor.
- `c360_gt_assin` / `c360_gt_tokens`: assinaturas e links de recebimento das guias.
- Funções: `c360_gt_liberar`, `c360_gt_receber`, `c360_gt_verificar`, `c360_portal_get`, `c360_portal_enviar` (portal) e edge function `c360-email` (Resend).
- Segredos da edge function: `RESEND_API_KEY` (obrigatório para enviar e-mail), `C360_FROM` (opcional, remetente), `C360_APP_URL` (opcional).

Desenvolvido por DomDevLabs — domdevlabs@gmail.com
