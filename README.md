# Compras360JB — Suprimentos de obra pública

Sistema web de compras para construtoras de obras públicas: requisição no canteiro, trava pela planilha orçamentária da licitação (importada em .xlsx), cotação com portal do fornecedor e mapa comparativo (frete + DIFAL), aprovação por alçada, ordem de compra, recebimento pelo XML da NF-e, estoque, contas a pagar, contratos guarda-chuva, medições de empreiteiros e compliance de fornecedores.

- Versão: 1.13.0
- `index.html`: o sistema (login Google ou link por e-mail; dados no Supabase, tabelas `c360_*`).
- `portal.html`: portal do fornecedor (abre pelo link enviado na cotação, sem login).
- `receber.html`: conferência e recebimento da guia de transporte (link enviado ao recebedor).
- `verificar.html`: verificação pública da autenticidade de uma guia pelo código.
- `insumos.json`: catálogo padrão (planilha Relação de Insumos 2026, 573 itens).
- `modelo-planilha-orcamentaria.xlsx`: planilha modelo (Relação de Insumos + ETAPA DA OBRA, QUANTIDADE, PREÇO UNITÁRIO, VALOR TOTAL). É o padrão de todo o sistema: orçamento por obra, guia de transporte (tela, PDF e XLSX), entrada no Galpão, estoque e exportações.
- Fora do domínio publicado (ex.: aberto como arquivo), roda em modo demonstração com dados no navegador.

## Backend (Supabase — projeto Araleo, tabelas separadas)
- `c360_membros`: quem tem acesso e o papel (admin, operador, aprovador, consulta).
- `c360_registros`: dados do sistema (um registro por obra, requisição, contrato etc.).
- `c360_convites`: convites de cotação do portal do fornecedor.
- `c360_gt_assin` / `c360_gt_tokens`: assinaturas e links de recebimento das guias.
- Funções: `c360_gt_liberar`, `c360_gt_receber`, `c360_gt_verificar`, `c360_portal_get`, `c360_portal_enviar` (portal) e edge function `c360-email` (Resend).
- Segredos da edge function: `RESEND_API_KEY` (obrigatório para enviar e-mail), `C360_FROM` (opcional, remetente), `C360_APP_URL` (opcional).

Desenvolvido por DomDevLabs — domdevlabs@gmail.com

## Novidades v1.13.0 — fluxo por setores
- Setores: **Obras** (pedem material e mandam sobra para outras obras), **Galpão** (guarda e libera material), **Suprimento** (cota e compra), **Diretoria** (autoriza as compras) e **Finança** (paga). Cada pessoa tem um setor no cadastro.
- Tem no Galpão: o próprio Galpão decide o que manda, gera a guia e libera na hora (qualquer pessoa do Galpão). Sobra de obra: libera o responsável da obra de origem.
- Não tem no Galpão (o Galpão decide): vira requisição → Suprimento cota → Diretoria autoriza → Suprimento emite a OC → recebimento → Finança paga.
- Requisições que estavam aguardando aprovação passaram para a autorização da Diretoria. OC também sai com o código da empresa (AG-OC / JB-OC).
- Resend: avisos vão para o setor certo (o servidor acha as pessoas do setor), com o logo da empresa (Ágabo ou JESBAN) no topo do e-mail. Código da função em `supabase-c360-email.ts`.

## Novidades v1.12.0
- Logo da JESBAN nas guias (tela e PDF) e nas requisições das obras JB (v1.12.1).
- "Hub" passou a se chamar **Galpão** (Almoxarifado Central) em todo o sistema, nos PDFs e nos dados já gravados.
- Duas empresas: **AG · ÁGABO** e **JB · JESBAN**. Cada obra é de uma empresa, e os números saem com o código dela: pedido `AG-PED-2026-0001`, guia `AG-GT-2026-0001`, requisição `AG-RQ-0001`. A etiqueta da empresa aparece nas listas, no detalhe e no PDF da guia (obras JB saem sem o logo da Ágabo).
- Fluxo: quem já assinou aparece pelo nome; quem falta aparece só pelo setor (Galpão, Obra AG-02, Diretoria…).
- Quem faz o pedido já autoriza: se o solicitante também é aprovador da requisição, a etapa dele nasce assinada ("Autorizado ao fazer o pedido"). O servidor confere.
- Sem responsáveis por região: só responsáveis por obra (as pessoas de exemplo foram renomeadas).

## Novidades v1.11.0
- "Pedir Material": pede do Galpão (Galpão / Almoxarifado) **ou de outra obra** que tenha sobra; a obra de origem recebe o aviso e gera a guia.
- Material que não existe em nenhum lugar: botão "Cadastrar material novo" no padrão da Relação de Insumos (entra no catálogo como pendente de validação e vai para compra).
- Aviso "coloque o app na tela" só aparece em celular.
- Tela "Cadastro de pessoas" (só administradores): quem está cadastrado, função, obras, telas, filtros e exportação XLSX.
- Menu lateral por função: cada pessoa vê só as telas da sua função (ex.: engenheiro vê Painel, Pedir Material, Acompanhar processos, Guias, Requisições e Estoque). O admin pode ajustar pessoa por pessoa.
- Quem é gerente ou engenheiro de uma obra passa a vê-la automaticamente (também no servidor).

## Segurança (v1.10.0)
- Regras críticas no servidor (gatilho `c360_reg_guard` no Supabase): aprovação só pelo aprovador da alçada logado com o próprio e-mail; liberação de estouro só pela diretoria; guia liberada/recebida só pelas funções de assinatura e travada depois de liberada; dados bancários, PIX e CNPJ de fornecedor, pessoas, obras e alçadas só por administradores; movimentos de estoque e histórico sem edição.
- Leitura filtrada por obra no servidor (política `c360_reg_sel` + `c360_ve`), conforme o escopo de cada pessoa.
- "Usando como" no modo online é só leitura.
- Link de recebimento vale 7 dias (renovado a cada reenvio) e assina com o nome do recebedor indicado.
- Login por link só para e-mails cadastrados (o acesso é criado quando o administrador cadastra a pessoa).
- Cabeçalhos de segurança (CSP, X-Frame-Options, HSTS) em `vercel.json` e verificação de integridade (SRI) nos scripts de CDN.
