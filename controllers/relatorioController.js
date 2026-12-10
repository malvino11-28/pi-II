const AssinaturaModel = require("../models/assinaturaModel");
const CategoriaModel = require("../models/categoriaModel");
const CompraModel = require("../models/compraModel");
const ContasPagarModel = require("../models/contasPagarModel");
const DescarteModel = require("../models/descarteModel");
const EntregaModel = require("../models/entregaModel");
const MarcaModel = require("../models/marcaModel");
const PedidoModel = require("../models/pedidoModel");
const PessoaFisicaModel = require("../models/pessoaFisicaModel");
const PessoaJuridicaModel = require("../models/pessoaJuridicaModel");
const PlanoModel = require("../models/planoModel");
const ProdutoModel = require("../models/produtoModel");
const PromocaoModel = require("../models/promocaoModel");

function lerFiltros(query) {
    let nomes = [
        "inicio", "fim", "marca", "categoria", "produto",
        "status", "cliente", "recebimento", "regiao",
        "percentual", "fornecedor", "validade",
        "estoqueMin", "estoqueMax", "ordem",
        "plano", "ativos", "proximoVencimento", "ticketMin",
        "ticketMax", "quantidadeCompras", "matricula", "cargo",
        "pagamentoCompra", "compra"
    ];

    let filtros = {};

    for (let i = 0; i < nomes.length; i++) {
        filtros[nomes[i]] = "";

        if (typeof query[nomes[i]] == "string") {
            filtros[nomes[i]] = query[nomes[i]].trim();
        }
    }

    return filtros;
}

function validarPeriodo({ inicio, fim }) {
    for (const valor of [inicio, fim]) {
        if (!valor) continue;
        const data = new Date(valor + "T00:00:00Z");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || isNaN(data.getTime()) ||
            data.toISOString().slice(0, 10) !== valor) {
            return "Informe uma data válida.";
        }
    }
    if (inicio && fim && inicio > fim) return "A data final deve ser igual ou posterior à inicial.";
    return "";
}

function validarQuantidade(valor) {
    if (valor && !/^\d+$/.test(valor)) return "Informe um número inteiro de compras, igual ou maior que zero.";
    return "";
}

function validarTicket({ ticketMin, ticketMax }) {
    for (const valor of [ticketMin, ticketMax]) {
        if (valor && !/^\d+(\.\d{1,2})?$/.test(valor)) {
            return "Informe um ticket igual ou maior que zero, com até duas casas decimais.";
        }
    }
    if (ticketMin && ticketMax && Number(ticketMin) > Number(ticketMax)) {
        return "O ticket máximo deve ser igual ou maior que o mínimo.";
    }
    return "";
}

class RelatorioController {
    async descartes(req, res) {
        let filtros = lerFiltros(req.query);

        let lista = await new DescarteModel().listarDescartes(filtros);
        let marcas = await new MarcaModel().listarMarcas(true);
        let categorias = await new CategoriaModel().listarCategoria(true);
        let produtos = await new ProdutoModel().listarProdutos(null, "identificacao");

        res.render("admin/relatorios/descartes", {
            lista: lista,
            filtros: filtros,
            marcas: marcas,
            categorias: categorias,
            produtos: produtos
        });
    }

    async promocoes(req, res) {
        let filtros = lerFiltros(req.query);

        let lista = await new PromocaoModel().listarPromocoes(filtros);
        let marcas = await new MarcaModel().listarMarcas(true);
        let categorias = await new CategoriaModel().listarCategoria(true);

        res.render("admin/relatorios/promocoes", {
            lista: lista,
            filtros: filtros,
            marcas: marcas,
            categorias: categorias
        });
    }

    async cancelamentos(req, res) {
        let filtros = lerFiltros(req.query);

        let lista = await new PedidoModel().listarPedidosAdmin(filtros, "cancelamentos");
        let clientes = await new PessoaFisicaModel().listarPF(true);

        res.render("admin/relatorios/cancelamentos", {
            lista: lista,
            filtros: filtros,
            clientes: clientes
        });
    }

    async entregas(req, res) {
        let filtros = lerFiltros(req.query);

        let lista = await new EntregaModel().listarEntregas(filtros);
        let clientes = await new PessoaFisicaModel().listarPF(true);

        res.render("admin/relatorios/entregas", {
            lista: lista,
            filtros: filtros,
            clientes: clientes
        });
    }

    async pedidos(req, res) {
        let filtros = lerFiltros(req.query);

        let lista = await new PedidoModel().listarPedidosAdmin(filtros);
        let clientes = await new PessoaFisicaModel().listarPF(true);
        let recebimentos = ["PIX", "Cartão", "Dinheiro"];

        res.render("admin/relatorios/pedidos", {
            lista: lista,
            filtros: filtros,
            clientes: clientes,
            recebimentos: recebimentos
        });
    }

    async produtos(req, res) {
        let filtros = lerFiltros(req.query);

        let lista = await new ProdutoModel().listarProdutos(filtros);
        let marcas = await new MarcaModel().listarMarcas(true);
        let categorias = await new CategoriaModel().listarCategoria(true);
        let fornecedores = await new PessoaJuridicaModel().listarPJ(null, "identificacao");

        res.render("admin/relatorios/produtos", {
            lista: lista,
            filtros: filtros,
            marcas: marcas,
            categorias: categorias,
            fornecedores: fornecedores
        });
    }

    async socios(req, res) {
        const filtros = lerFiltros(req.query);
        const erro = validarPeriodo(filtros);
        const lista = erro ? [] : await new AssinaturaModel().listarAssinaturas(filtros);
        const planos = await new PlanoModel().listarPlanos();
        res.status(erro ? 400 : 200).render("admin/relatorios/socios", {
            filtros, lista, erro, planos
        });
    }

    async desempenhoComercial(req, res) {
        const filtros = lerFiltros(req.query);
        const erro = validarTicket(filtros);
        const lista = erro ? [] : await new PedidoModel().listarPedidosAdmin(filtros, "desempenho-comercial");
        res.status(erro ? 400 : 200).render("admin/relatorios/desempenho-comercial", {
            filtros, lista, erro
        });
    }

    async fornecedores(req, res) {
        const filtros = lerFiltros(req.query);
        const erro = validarPeriodo(filtros) || validarQuantidade(filtros.quantidadeCompras);
        const fornecedorModel = new PessoaJuridicaModel();
        const lista = erro ? [] : await fornecedorModel.listarPJ(filtros);
        const fornecedores = await fornecedorModel.listarPJ(null, "identificacao");
        res.status(erro ? 400 : 200).render("admin/relatorios/fornecedores", {
            filtros, lista, erro, fornecedores
        });
    }

    async compras(req, res) {
        const filtros = lerFiltros(req.query);
        const erro = validarPeriodo(filtros);
        const lista = erro ? [] : await new CompraModel().listarCompras(filtros);
        const fornecedores = await new PessoaJuridicaModel().listarPJ(null, "identificacao");
        const compraSelecionada = lista.find(linha => String(linha.COD_COMPRA) === filtros.compra);
        const parcelas = compraSelecionada ? await new ContasPagarModel().listarParcelas(compraSelecionada.COD_COMPRA) : [];
        const parametros = new URLSearchParams({
            fornecedor: filtros.fornecedor,
            inicio: filtros.inicio,
            fim: filtros.fim,
            pagamentoCompra: filtros.pagamentoCompra
        });

        res.status(erro ? 400 : 200).render("admin/relatorios/compras", {
            filtros, lista, erro, fornecedores, compraSelecionada, parcelas,
            linkCompras: "/admin/relatorios/compras?" + parametros.toString()
        });
    }

    async funcionarios(req, res) {
        const filtros = lerFiltros(req.query);
        const lista = await new PessoaFisicaModel().listarFun(filtros);
        res.render("admin/relatorios/funcionarios", {
            filtros, lista
        });
    }
}

module.exports = RelatorioController;
