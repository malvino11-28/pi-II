const ProdutoModel = require("../models/produtoModel");
const CategoriaModel = require("../models/categoriaModel");
const LoteModel = require("../models/loteModel");
const ItemPromoModel = require("../models/itemPromoModel");

async function carregarCatalogo() {
    let produtoModel = new ProdutoModel();
    let categoriaModel = new CategoriaModel();
    let loteModel = new LoteModel();
    let itemPromoModel = new ItemPromoModel();

    let produtos = await produtoModel.listarProdutos();
    let categorias = await categoriaModel.listarCategoria();

    let lista = [];

    for (let i = 0; i < produtos.length; i++) {
        let produto = produtos[i];

        let lotes = await loteModel.listarLotesDisponiveis(
            produto.COD_PROD
        );

        let quantidadeMinima =
            produto.UNI_MEDIDA_PROD === "UN" ? 1 : 0.01;

        let lote = null;
        let precoPromocional = null;
        let nomeCategoria = "";

        for (let j = 0; j < categorias.length; j++) {
            if (categorias[j].COD_CAT == produto.COD_CAT) {
                nomeCategoria = categorias[j].NOME_CAT;

                if (!categorias[j].imagem && produto.IMAGEM_PROD) {
                    categorias[j].imagem = produto.IMAGEM_PROD;
                }
            }
        }

        for (let j = 0; j < lotes.length && lote == null; j++) {
            if (Number(lotes[j].EST_LOTE) >= quantidadeMinima) {
                lote = lotes[j];
            }
        }

        if (lote) {
            let promocao = await itemPromoModel.obterValorVigente(
                produto.COD_PROD,
                lote.COD_LOTE,
                quantidadeMinima
            );

            if (
                promocao &&
                Number(promocao.VALOR_PROMO) <
                Number(produto.VALOR_UNI_PROD)
            ) {
                precoPromocional = Number(promocao.VALOR_PROMO);
            }
        }

        lista.push({
            produto: produto,
            categoria: nomeCategoria,
            disponivel: lote !== null,
            precoPromocional: precoPromocional
        });
    }

    return {
        lista,
        categorias
    };
}

module.exports = carregarCatalogo;