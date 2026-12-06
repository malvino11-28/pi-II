const RelatorioModel = require("../models/relatorioModel");

const PlanoModel = require("../models/planoModel");

function lerFiltros(query) {
    let nomes = [
        "inicio", "fim", "marca", "categoria", "produto",
        "status", "cliente", "recebimento", "regiao",
        "percentual", "fornecedor", "validade",
        "estoqueMin", "estoqueMax", "ordem",
        "plano", "ativos", "proximoVencimento", "ticketMin",
        "ticketMax", "quantidadeCompras", "matricula", "cargo"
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
        let model = new RelatorioModel();
        let filtros = lerFiltros(req.query);

        let lista = await model.listarDescartes(filtros);
        let marcas = await model.listarMarcas();
        let categorias = await model.listarCategorias();
        let produtos = await model.listarNomesProdutos();

        res.render("admin/relatorios/descartes", {
            lista: lista,
            filtros: filtros,
            marcas: marcas,
            categorias: categorias,
            produtos: produtos
        });
    }

    async promocoes(req, res) {
        let model = new RelatorioModel();
        let filtros = lerFiltros(req.query);

        let lista = await model.listarPromocoes(filtros);
        let marcas = await model.listarMarcas();
        let categorias = await model.listarCategorias();

        res.render("admin/relatorios/promocoes", {
            lista: lista,
            filtros: filtros,
            marcas: marcas,
            categorias: categorias
        });
    }

    async cancelamentos(req, res) {
        let model = new RelatorioModel();
        let filtros = lerFiltros(req.query);

        let lista = await model.listarCancelamentos(filtros);
        let clientes = await model.listarClientes();

        res.render("admin/relatorios/cancelamentos", {
            lista: lista,
            filtros: filtros,
            clientes: clientes
        });
    }

    async entregas(req, res) {
        let model = new RelatorioModel();
        let filtros = lerFiltros(req.query);

        let lista = await model.listarEntregas(filtros);
        let clientes = await model.listarClientes();

        res.render("admin/relatorios/entregas", {
            lista: lista,
            filtros: filtros,
            clientes: clientes
        });
    }

    async pedidos(req, res) {
        let model = new RelatorioModel();
        let filtros = lerFiltros(req.query);

        let lista = await model.listarPedidos(filtros);
        let clientes = await model.listarClientes();
        let recebimentos = await model.listarFormasRecebimento();

        res.render("admin/relatorios/pedidos", {
            lista: lista,
            filtros: filtros,
            clientes: clientes,
            recebimentos: recebimentos
        });
    }

    async produtos(req, res) {
        let model = new RelatorioModel();
        let filtros = lerFiltros(req.query);

        let lista = await model.listarProdutos(filtros);
        let marcas = await model.listarMarcas();
        let categorias = await model.listarCategorias();
        let fornecedores = await model.listarFornecedores();

        res.render("admin/relatorios/produtos", {
            lista: lista,
            filtros: filtros,
            marcas: marcas,
            categorias: categorias,
            fornecedores: fornecedores
        });
    }

    async socios(req, res) {
        const model = new RelatorioModel();
        const filtros = lerFiltros(req.query);
        const erro = validarPeriodo(filtros);
        const lista = erro ? [] : await model.listarSocios(filtros);
        const planos = await new PlanoModel().listarPlanos();
        res.status(erro ? 400 : 200).render("admin/relatorios/socios", {
            filtros, lista, erro, planos
        });
    }

    async desempenhoComercial(req, res) {
        const model = new RelatorioModel();
        const filtros = lerFiltros(req.query);
        const erro = validarTicket(filtros);
        const lista = erro ? [] : await model.listarDesempenhoComercial(filtros);
        res.status(erro ? 400 : 200).render("admin/relatorios/desempenho-comercial", {
            filtros, lista, erro
        });
    }

    async fornecedores(req, res) {
        const model = new RelatorioModel();
        const filtros = lerFiltros(req.query);
        const erro = validarPeriodo(filtros) || validarQuantidade(filtros.quantidadeCompras);
        const lista = erro ? [] : await model.listarRelatorioFornecedores(filtros);
        const fornecedores = await model.listarFornecedores();
        res.status(erro ? 400 : 200).render("admin/relatorios/fornecedores", {
            filtros, lista, erro, fornecedores
        });
    }

    async compras(req, res) {
        const model = new RelatorioModel();
        const filtros = lerFiltros(req.query);
        const erro = validarPeriodo(filtros);
        const lista = erro ? [] : await model.listarCompras(filtros);
        const fornecedores = await model.listarFornecedores();
        res.status(erro ? 400 : 200).render("admin/relatorios/compras", {
            filtros, lista, erro, fornecedores
        });
    }

    async funcionarios(req, res) {
        const model = new RelatorioModel();
        const filtros = lerFiltros(req.query);
        const lista = await model.listarFuncionarios(filtros);
        res.render("admin/relatorios/funcionarios", {
            filtros, lista
        });
    }
}

module.exports = RelatorioController;