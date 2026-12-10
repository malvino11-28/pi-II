const express = require("express");
const adminController = require("../controllers/adminController");
const PedidoController = require("../controllers/pedidoController");
const AuthMiddleware = require("../middleware/authMiddleware");
const multer = require("multer");

const router = express.Router()
const upload = multer({});

let controller = new adminController;
let pedidoController = new PedidoController();
let auth = new AuthMiddleware();

router.get("/admin", auth.autenticarFuncionario, controller.rotaDashboardView);

router.get("/admin/cadastrar-clientes", auth.autenticarFuncionario, controller.rotaCadastrarClientesView);
router.post("/admin/cadastrar-clientes", auth.autenticarFuncionario, controller.rotaCadastrarClientes);
router.get("/admin/alterar-cliente/:id", auth.autenticarFuncionario, controller.alterarClienteView)
router.post("/admin/excluir-cliente", auth.autenticarFuncionario, controller.rotaExcluirCliente);

router.get("/admin/cadastrar-fornecedores", auth.autenticarFuncionario, controller.rotaCadastrarFornecedorView);
router.post("/admin/cadastrar-fornecedores", auth.autenticarFuncionario, controller.rotaCadastrarFornecedor);
router.get("/admin/alterar-fornecedores/:id", auth.autenticarFuncionario, controller.rotaAlterarFornecedorView);
router.post("/admin/excluir-fornecedor", auth.autenticarFuncionario, controller.rotaExcluirFornecedor);

router.get("/admin/produto", auth.autenticarFuncionario, controller.rotaGerenciarProdutoView);

router.get("/admin/produto/gerenciamento-produto", auth.autenticarFuncionario, controller.rotaGerenciarProduto);
router.post("/admin/produto/cadastrar-produto", auth.autenticarFuncionario, upload.single("imagem"), controller.rotaCadastrarProduto);
router.post("/admin/produto/excluir-produto", auth.autenticarFuncionario, controller.rotaExcluirProduto);
router.get("/admin/produto/gerenciamento-produto/alterar-produto/:id", auth.autenticarFuncionario, controller.rotaAtualizarProduto);
router.post("/admin/produto/cadastrar-produto-info-nutri", auth.autenticarFuncionario, controller.rotaCadastrarInfoNutri);
router.post("/admin/produto/atualizar-info-nutri", auth.autenticarFuncionario, controller.rotaAtualizarInfoNutri);
router.post("/admin/produto/excluir-info-nutri", auth.autenticarFuncionario, controller.rotaExcluirInfoNutri);

router.get("/admin/produto/gerenciamento-marca", auth.autenticarFuncionario, controller.rotaGerenciarMarca);
router.post("/admin/produto/cadastrar-marca", auth.autenticarFuncionario, controller.rotaCadastrarMarca);
router.post("/admin/produto/excluir-marca", auth.autenticarFuncionario, controller.rotaExcluirMarca);
router.get("/admin/produto/gerenciamento-marca/alterar-marca/:id", auth.autenticarFuncionario, controller.rotaAlterarMarca);

router.get("/admin/produto/gerenciamento-categoria", auth.autenticarFuncionario, controller.rotaGerenciarCategoria);
router.post("/admin/produto/cadastrar-categoria", auth.autenticarFuncionario, controller.rotaCadastrarCategoria);
router.post("/admin/produto/excluir-categoria", auth.autenticarFuncionario, controller.rotaExcluirCategoria);
router.get("/admin/produto/gerenciamento-categoria/alterar-categoria/:id", auth.autenticarFuncionario, controller.rotaAlterarCategoria);

router.get("/admin/produto/gerenciamento-lote/:id", auth.autenticarFuncionario, controller.rotaGerenciamentoLote);
router.post("/admin/produto/cadastrar-lote", auth.autenticarFuncionario, controller.rotaCadastrarLote);
router.get("/admin/produto/gerenciamento-lote/alterar-lote/:id", auth.autenticarFuncionario, controller.rotaAlterarLote);
router.post("/admin/produto/excluir-lote", auth.autenticarFuncionario, controller.rotaExcluirLote);

router.get("/admin/pedidos", auth.autenticarFuncionario, controller.rotaGerenciarPedido);
router.get("/admin/pedidos/cadastrar", auth.autenticarFuncionario, pedidoController.rotaCadastrarPedidoView);
router.get("/admin/pedidos/cadastrar/enderecos/:idCliente", auth.autenticarFuncionario, pedidoController.rotaListarEnderecosPedido);
router.post("/admin/pedidos/cadastrar/calcular", auth.autenticarFuncionario, pedidoController.rotaCalcularPedido);
router.post("/admin/pedidos/cadastrar", auth.autenticarFuncionario, pedidoController.rotaSalvarPedidoFuncionario);
router.get("/admin/pedidos/:id", auth.autenticarFuncionario, controller.rotaDetalhesPedido);
router.get("/admin/pedidos/:id/controle", auth.autenticarFuncionario, controller.rotaControlePedido);
router.post("/admin/pedidos/:id/status", auth.autenticarFuncionario, controller.rotaAtualizarStatusPedido);
router.post("/admin/pedidos/:id/entrega", auth.autenticarFuncionario, controller.rotaDefinirEntregaPedido);

router.get("/admin/produto/descarte-lote/:id", auth.autenticarFuncionario, controller.rotaDescarteLote);
router.post("/admin/produto/descarte-lote/:id", auth.autenticarFuncionario, controller.rotaRegistrarDescarte);

router.get("/admin/efetuar-compra", auth.autenticarFuncionario, controller.rotaEfetuarCompraView);
router.post("/admin/efetuar-compra", auth.autenticarFuncionario, controller.rotaEfetuarCompra);
router.get("/admin/efetuar-compra/lotes/:idProduto", auth.autenticarFuncionario, controller.rotaListarLotesCompra);
router.get("/admin/produto/promocoes", auth.autenticarFuncionario, controller.rotaPromocoes);
router.post("/admin/produto/promocoes", auth.autenticarFuncionario, controller.rotaCadastrarPromocao);
router.post("/admin/produto/excluir-promocao", auth.autenticarFuncionario, controller.rotaExcluirPromocao);

module.exports = router;
