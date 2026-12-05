
# ZapStore SaaS - Armazenamento Local

O projeto foi configurado para utilizar **LocalStorage** para persistência de dados. Isso significa que todas as alterações feitas no painel administrativo (produtos, categorias, configurações de design) ficarão salvas apenas no seu navegador atual.

## Funcionalidades Ativas:
1. **Editor Visual**: Painel lateral com controles de cor, fonte e arredondamento (persistido localmente).
2. **Gestão de Cardápio**: Adição/Edição de produtos e categorias (persistido localmente).
3. **Pedidos**: Fluxo de pedidos via WhatsApp e Kanban administrativo (persistido localmente).
4. **Login**: Usuário `admin` e senha `123`.

---

⚠️ **Nota:** No final do desenvolvimento, reativaremos o Supabase para persistência em nuvem multi-usuário. Por enquanto, aproveite a agilidade do banco de dados local "standard" do navegador.
