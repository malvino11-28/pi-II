const express = require("express");
const RelatorioController = require("../controllers/relatorioController");
const AuthMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

let controller = new RelatorioController();
let auth = new AuthMiddleware();

router.get("/admin/relatorios/descartes", auth.autenticarFuncionario, controller.descartes);
router.get("/admin/relatorios/promocoes", auth.autenticarFuncionario, controller.promocoes);
router.get("/admin/relatorios/cancelamentos", auth.autenticarFuncionario, controller.cancelamentos);
router.get("/admin/relatorios/entregas", auth.autenticarFuncionario, controller.entregas);
router.get("/admin/relatorios/pedidos", auth.autenticarFuncionario, controller.pedidos);
router.get("/admin/relatorios/produtos", auth.autenticarFuncionario, controller.produtos);

router.get("/admin/relatorios/socios", auth.autenticarFuncionario, controller.socios);
router.get("/admin/relatorios/desempenho-comercial", auth.autenticarFuncionario, controller.desempenhoComercial);
router.get("/admin/relatorios/fornecedores", auth.autenticarFuncionario, controller.fornecedores);
router.get("/admin/relatorios/compras", auth.autenticarFuncionario, controller.compras);
router.get("/admin/relatorios/funcionarios", auth.autenticarFuncionario, controller.funcionarios);

module.exports = router;