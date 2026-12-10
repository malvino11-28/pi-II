const Database = require("../database/database");
const PedidoModel = require("../models/pedidoModel");
const ItemPedidoModel = require("../models/itemPedidoModel");
const ProdutoModel = require("../models/produtoModel");
const LoteModel = require("../models/loteModel");
const PessoaFisicaModel = require("../models/pessoaFisicaModel");
const ItemPromoModel = require("../models/itemPromoModel");
const EntregaModel = require("../models/entregaModel");
const EnderecoModel = require("../models/enderecoModel");

const FORMAS_PAGAMENTO = ["PIX", "Cartão", "Dinheiro"];
const banco = new Database();

async function calcularItensPedido(itens) {
    if (!Array.isArray(itens) || itens.length <= 0) {
        return {
            ok: false,
            msg: "Adicione mais produtos ao carrinho."
        };
    }

    let produtoModel = new ProdutoModel();
    let loteModel = new LoteModel();
    let itemPromoModel = new ItemPromoModel();

    let selec = [];
    let produtos = [];
    let total = 0;
    let totalNormal = 0;

    for (let i = 0; i < itens.length; i++) {
        if (!itens[i] ||
            !["string", "number"].includes(typeof itens[i].id) ||
            !["string", "number"].includes(typeof itens[i].quantidade)) {
            return {
                ok: false,
                msg: "Um dos itens do carrinho é inválido."
            };
        }

        let id = Number(itens[i].id);
        let qtd = Number(itens[i].quantidade);

        if (
            !Number.isSafeInteger(id) ||
            id <= 0 ||
            !Number.isFinite(qtd) ||
            qtd <= 0 ||
            qtd > 999.99 ||
            Number(qtd.toFixed(2)) !== qtd
        ) {
            return {
                ok: false,
                msg: "Produto ou quantidade inválida."
            };
        }

        for (let j = 0; j < produtos.length; j++) {
            if (produtos[j] == id) {
                return {
                    ok: false,
                    msg: "O mesmo produto foi enviado mais de uma vez."
                };
            }
        }

        produtos.push(id);

        let p = await produtoModel.obterProdutoId(id);

        if (!p) {
            return {
                ok: false,
                msg: "Um dos produtos não foi encontrado."
            };
        }

        if (p.UNI_MEDIDA_PROD == "UN" && !Number.isInteger(qtd)) {
            return {
                ok: false,
                msg: "Um dos produtos está com a quantidade inválida."
            };
        }

        let precoNormal = Number(p.VALOR_UNI_PROD);
        let lotes = await loteModel.listarLotesDisponiveis(id);
        let lote = null;

        for (let j = 0; j < lotes.length && lote == null; j++) {
            if (Number(lotes[j].EST_LOTE) >= qtd) {
                lote = lotes[j];
            }
        }

        if (!lote) {
            return {
                ok: false,
                msg: `Nenhum lote possui estoque suficiente para ${p.NOME_PROD}.`
            };
        }

        let valor = precoNormal;
        let codPromo = null;

        let promo = await itemPromoModel.obterValorVigente(
            id,
            lote.COD_LOTE,
            qtd
        );

        if (promo != null && Number(promo.VALOR_PROMO) < precoNormal) {
            valor = Number(promo.VALOR_PROMO);
            codPromo = promo.COD_PROMO;
        }

        let centavos = Math.round(valor * 100);
        let centesimos = Math.round(qtd * 100);

        let subtotal = Math.round(centavos * centesimos / 100) / 100;

        let subtotalNormal = Math.round(
            Math.round(precoNormal * 100) * centesimos / 100
        ) / 100;

        total = Number((total + subtotal).toFixed(2));
        totalNormal = Number((totalNormal + subtotalNormal).toFixed(2));

        if (total > 99999999.99) {
            return { ok: false, msg: "O total excede o valor máximo permitido para um pedido." };
        }

        selec.push({
            produtoId: id,
            nome: p.NOME_PROD,
            loteId: lote.COD_LOTE,
            quantidade: qtd,
            valorUnitario: valor,
            valorNormal: precoNormal,
            codPromo: codPromo,
            subtotalNormal: subtotalNormal,
            subtotal: subtotal
        });
    }

    return {
        ok: true,
        itens: selec,
        total: total,
        totalNormal: totalNormal,
        desconto: Number((totalNormal - total).toFixed(2))
    };
}

function codigoPedido(valor) {
    if ((typeof valor !== "string" && typeof valor !== "number") ||
        !/^\d+$/.test(valor)) {
        return null;
    }

    let codigo = Number(valor);
    return Number.isSafeInteger(codigo) && codigo > 0 ? codigo : null;
}

async function obterClientePedido(valor) {
    let idCliente = codigoPedido(valor);
    if (!idCliente) {
        return null;
    }

    let pessoaFisica = new PessoaFisicaModel();
    let cliente = await pessoaFisica.obterPorId(idCliente);
    return cliente && !cliente.MATRICULA_FUN ? cliente : null;
}

async function salvarPedido(codPessoa, dados, mensagemAssinatura, totalConferido = null) {
    let pessoaFisica = new PessoaFisicaModel();
    let socio = await pessoaFisica.consultarAssinatura(codPessoa);

    if (socio.length <= 0) {
        return { socio: false, ok: false, msg: mensagemAssinatura };
    }

    const { itens, formaRec, modalidade } = dados;
    const idEndereco = codigoPedido(dados.idEndereco);

    if (modalidade !== "Retirada" && modalidade !== "Entrega") {
        return { ok: false, msg: "Modalidade de atendimento inválida." };
    }

    if (modalidade === "Entrega") {
        let enderecoModel = new EnderecoModel();
        let enderecos = await enderecoModel.listarEnderecosCliente(codPessoa);

        if (!enderecos.some(endereco => Number(endereco.COD_END) === idEndereco)) {
            return { ok: false, msg: "Selecione um endereço válido." };
        }
    }

    if (!Array.isArray(itens) || itens.length === 0) {
        return { ok: false, msg: "Adicione produtos ao carrinho." };
    }

    if (!FORMAS_PAGAMENTO.includes(formaRec)) {
        return { ok: false, msg: "Forma de pagamento inválida." };
    }

    let calculo = await calcularItensPedido(itens);

    if (!calculo.ok) {
        return calculo;
    }

    if (totalConferido !== null && totalConferido !== calculo.total) {
        return {
            ok: false,
            msg: "O valor do pedido mudou. Confira os valores atualizados e confirme novamente.",
            calculo: calculo
        };
    }

    let pedido = new PedidoModel();
    pedido.COD_PESSOA = codPessoa;
    pedido.COD_PROMO = null;
    pedido.FORMA_REC_PED = formaRec;
    pedido.TOTAL_PED = calculo.total;

    let erroGravacao;
    let resultado = await banco.transacao(async conexao => {
        if (!await pedido.salvarPedido(conexao)) {
            erroGravacao = "Não foi possível registrar o pedido.";
            return false;
        }

        if (modalidade === "Entrega") {
            let entregaModel = new EntregaModel();
            let entregaSalva = await entregaModel.definirEntregaPedido(
                pedido.COD_PED, idEndereco, "9999-12-31", conexao
            );

            if (!entregaSalva) {
                erroGravacao = "Não foi possível registrar a entrega do pedido.";
                return false;
            }
        }

        let loteModel = new LoteModel();

        let itensParaGravar = [...calculo.itens].sort((a, b) => a.produtoId - b.produtoId);
        for (let linha of itensParaGravar) {
            let itemPedido = new ItemPedidoModel(
                pedido.COD_PED,
                linha.produtoId,
                linha.loteId,
                linha.quantidade,
                linha.valorUnitario
            );

            if (!await itemPedido.salvarItemPedido(conexao)) {
                erroGravacao = "Erro ao registrar um dos itens do pedido.";
                return false;
            }

            let baixou = await loteModel.baixarEstoque(
                linha.loteId,
                linha.quantidade,
                linha.codPromo,
                linha.valorUnitario,
                false,
                conexao
            );

            if (!baixou) {
                erroGravacao = "Erro ao atualizar o estoque de um dos lotes.";
                return false;
            }
        }

        return {
            ok: true,
            msg: "Pedido realizado com sucesso!",
            codPedido: pedido.COD_PED,
            total: calculo.total
        };
    });

    return resultado || { ok: false, msg: erroGravacao };
}

class PedidoController {

    async rotaSalvarPedido(req, res) {
        if (!req.cliente || !req.cliente.COD_PESSOA) {
            return res.send({
                ok: false,
                msg: "Faça um login válido antes de fazer um pedido!"
            });
        }

        let resultado = await salvarPedido(
            req.cliente.COD_PESSOA,
            req.body || {},
            "Você precisa de uma assinatura ativa e dentro da validade para fazer um pedido."
        );

        return res.send(resultado);
    }

    async rotaCadastrarPedidoView(req, res) {
        let pessoaFisica = new PessoaFisicaModel();
        let produtoModel = new ProdutoModel();
        let [pessoas, produtos] = await Promise.all([
            pessoaFisica.listarPF(),
            produtoModel.listarProdutos()
        ]);

        let clientes = new Map();
        for (let pessoa of pessoas) {
            if (!pessoa.MATRICULA_FUN) {
                clientes.set(pessoa.COD_PESSOA, pessoa);
            }
        }

        return res.render("admin/cadastrarPedido", {
            clientes: [...clientes.values()].sort((a, b) => a.NOME_PF.localeCompare(b.NOME_PF, "pt-BR")),
            produtos: produtos,
            formasRecebimento: FORMAS_PAGAMENTO
        });
    }

    async rotaListarEnderecosPedido(req, res) {
        let cliente = await obterClientePedido(req.params.idCliente);
        if (!cliente) {
            return res.status(400).send({ ok: false, msg: "Selecione um cliente válido." });
        }

        let enderecoModel = new EnderecoModel();
        let enderecos = await enderecoModel.listarEnderecosCliente(cliente.COD_PESSOA);

        return res.send({ ok: true, enderecos });
    }

    async rotaSalvarPedidoFuncionario(req, res) {
        let dados = req.body || {};
        let cliente = await obterClientePedido(dados.idCliente);

        if (!cliente) {
            return res.status(400).send({ ok: false, msg: "Selecione um cliente válido." });
        }

        let resultado = await salvarPedido(
            cliente.COD_PESSOA,
            dados,
            "O cliente precisa de uma assinatura ativa e dentro da validade para fazer um pedido.",
            dados.totalConferido
        );

        return res.send(resultado);
    }

    async rotaCalcularPedido(req, res) {
        let calculo = await calcularItensPedido((req.body || {}).itens);
        return res.send(calculo);
    }
}

module.exports = PedidoController;
