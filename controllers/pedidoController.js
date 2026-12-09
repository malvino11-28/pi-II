const PedidoModel = require("../models/pedidoModel");
const ItemPedidoModel = require("../models/itemPedidoModel");
const ProdutoModel = require("../models/produtoModel");
const LoteModel = require("../models/loteModel");
const PessoaFisicaModel = require("../models/pessoaFisicaModel");
const ItemPromoModel = require("../models/itemPromoModel");
const EntregaModel = require("../models/entregaModel");
const EnderecoModel = require("../models/enderecoModel");

const FORMAS_PAGAMENTO = ["PIX", "Cartão", "Dinheiro"];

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
        if (!itens[i]) {
            return {
                ok: false,
                msg: "Um dos itens do carrinho é inválido."
            };
        }

        let id = Number(itens[i].id);
        let qtd = Number(itens[i].quantidade);

        if (
            !Number.isInteger(id) ||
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

class PedidoController {

    async rotaSalvarPedido(req, res) {
        if (!req.cliente || !req.cliente.COD_PESSOA) {
            return res.send({
                ok: false,
                msg: "Faça um login válido antes de fazer um pedido!"
            });
        }

        let pessoaFisica = new PessoaFisicaModel();
        let codPessoa = req.cliente.COD_PESSOA;

        let socio = await pessoaFisica.consultarAssinatura(codPessoa);

        if (socio.length <= 0) {
            return res.send({
                socio: false,
                ok: false,
                msg: "Você precisa de uma assinatura ativa e dentro da validade para fazer um pedido."
            });
        }

        const itens = req.body.itens;
        const formaRec = req.body.formaRec;

        const modalidade = req.body.modalidade;
        const idEndereco = Number(req.body.idEndereco);

        if (modalidade !== "Retirada" && modalidade !== "Entrega") {
            return res.send({
                ok: false,
                msg: "Modalidade de atendimento inválida."
            });
        }

        if (modalidade === "Entrega") {
            let enderecoModel = new EnderecoModel();
            let enderecos = await enderecoModel.listarEnderecosCliente(codPessoa);

            let enderecoValido = false;

            for (let i = 0; i < enderecos.length; i++) {
                if (Number(enderecos[i].COD_END) === idEndereco) {
                    enderecoValido = true;
                }
            }

            if (!enderecoValido) {
                return res.send({
                    ok: false,
                    msg: "Selecione um endereço válido."
                });
            }
        }

        if (!Array.isArray(itens) || itens.length === 0) {
            return res.send({
                ok: false,
                msg: "Adicione produtos ao carrinho."
            });
        }

        if (!FORMAS_PAGAMENTO.includes(formaRec)) {
            return res.send({
                ok: false,
                msg: "Forma de pagamento inválida."
            });
        }

        let calculo = await calcularItensPedido(itens);

        if (!calculo.ok) {
            return res.send(calculo);
        }

        let listaItens = calculo.itens;
        let valorTotal = calculo.total;

        let pedido = new PedidoModel();

        pedido.COD_PESSOA = codPessoa;
        pedido.COD_PROMO = null;
        pedido.FORMA_REC_PED = formaRec;
        pedido.TOTAL_PED = valorTotal;

        let resultadoPedido = await pedido.salvarPedido();

        if (!resultadoPedido) {
            return res.send({
                ok: false,
                msg: "Não foi possível registrar o pedido."
            });
        }

        let codPedido = pedido.COD_PED;

        if (modalidade === "Entrega") {
            let entregaModel = new EntregaModel();

            let entregaSalva = await entregaModel.definirEntregaPedido(codPedido, idEndereco, "9999-12-31");

            if (!entregaSalva) {
                await pedido.excluirPedido(codPedido);

                return res.send({
                    ok: false,
                    msg: "Não foi possível registrar a entrega do pedido."
                });
            }
        }

        let loteModel = new LoteModel();

        for (let i = 0; i < listaItens.length; i++) {
            let linha = listaItens[i];

            let itemPedido = new ItemPedidoModel(
                codPedido,
                linha.produtoId,
                linha.loteId,
                linha.quantidade,
                linha.valorUnitario
            );

            let itemGravado = await itemPedido.salvarItemPedido();

            if (!itemGravado) {
                return res.send({
                    ok: false,
                    msg: "Erro ao registrar um dos itens do pedido."
                });
            }

            let baixou = await loteModel.baixarEstoque(
                linha.loteId,
                linha.quantidade,
                linha.codPromo,
                linha.valorUnitario
            );

            if (!baixou) {
                return res.send({
                    ok: false,
                    msg: "Erro ao atualizar o estoque de um dos lotes."
                });
            }
        }

        return res.send({
            ok: true,
            msg: "Pedido realizado com sucesso!",
            codPedido: codPedido,
            total: valorTotal
        });
    }

    async rotaCalcularPedido(req, res) {
        let calculo = await calcularItensPedido(req.body.itens);

        return res.send(calculo);
    }
}

module.exports = PedidoController;