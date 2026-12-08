const LoteModel = require("../models/loteModel");
const ProdutoModel = require("../models/produtoModel");
const CategoriaModel = require("../models/categoriaModel");
const MarcaModel = require("../models/marcaModel");
const InformacoesNutricionaisModel = require("../models/informacoesNutricionaisModel");
const carregarCatalogo = require("../utils/catalogo");

async function renderizarCatalogo(req, res, view, tipo) {
    let catalogo = await carregarCatalogo();

    let categoria = Number(req.query.categoria || 0);
    let busca = String(req.query.busca || "").trim().toLowerCase();

    let lista = [];

    for (let i = 0; i < catalogo.lista.length; i++) {
        let item = catalogo.lista[i];
        let produto = item.produto;

        let nomeCategoria = item.categoria.toLowerCase();

        let utensilio =
            /utens[ií]lio|acess[oó]rio|faca|talher|grelha|espeto|copo|ta[çc]a|t[aá]bua/.test(nomeCategoria);

        let churrasqueira =
            utensilio ||
            /churrasc|carv[aã]o|acendedor/.test(nomeCategoria);

        if (tipo === "churrasqueira" && !churrasqueira) {
            continue;
        }

        if (tipo === "utensilios" && !utensilio) {
            continue;
        }

        if (tipo === "ofertas" && item.precoPromocional === null) {
            continue;
        }

        if (categoria > 0 && produto.COD_CAT != categoria) {
            continue;
        }

        if (
            busca !== "" &&
            !produto.NOME_PROD.toLowerCase().includes(busca) &&
            !nomeCategoria.includes(busca)
        ) {
            continue;
        }

        lista.push(item);
    }

    return res.render(view, {
        lista: lista,
        categorias: catalogo.categorias,
        categoriaSelecionada: categoria,
        busca: busca,
        rotaCatalogo: req.path
    });
}

class productController {

  async rotaProdutos(req, res) {
      return renderizarCatalogo(
          req, res, "products/produtos", "todos"
      );
  }

  async rotaChurrasqueira(req, res) {
      return renderizarCatalogo(
          req, res, "products/churrasqueira", "churrasqueira"
      );
  }

  async rotaUtensilios(req, res) {
      return renderizarCatalogo(
          req, res, "products/utensilios", "utensilios"
      );
  }

  async rotaOfertas(req, res) {
      return renderizarCatalogo(
          req, res, "products/ofertas", "ofertas"
      );
  }

  async rotaDetalhesProduto(req, res) {
    const id = req.params.id;

    if (!id || id <= 0) {
      return res.redirect("/produtos");
    }
    
    const produto = new ProdutoModel;
    const lote = new LoteModel;
    const categoria = new CategoriaModel;
    const marca = new MarcaModel;
    const infoNutri = new InformacoesNutricionaisModel();
    let p = await produto.obterProdutoId(id);

    if (!p) {
      return res.redirect("/produtos");
    }

    let l = await lote.listarLotesDisponiveis(id);
    let c = await categoria.obterCategoriaId(p.COD_CAT);
    let m = await marca.obterPorId(p.COD_MAR);
    let iN = await infoNutri.listarInfoNutri(id);

    let estoque = 0;

    for (let i = 0; i < l.length; i++) {
        if (Number(l[i].EST_LOTE) > estoque) {
            estoque = Number(l[i].EST_LOTE);
        }
    }

    estoque = Math.min(estoque, 999.99);

    if (p.UNI_MEDIDA_PROD === "UN") {
      estoque = Math.floor(estoque);
    }

    const categoriaNome = c.NOME_CAT;
    const marcaNome = m.NOME_MAR;
    res.render("products/detalhes-produto.ejs", {
      layout: "layout/produtoLayout.ejs",
      produto: p,
      lote: l,
      estoque,
      categoriaNome,
      marcaNome,
      iN
    });
  }

  async obterProdutoCarrinho(req, res) {
    const id = req.params.id;
    const produto = new ProdutoModel();

    const p = await produto.obterProdutoId(id);

    if (!p) {
      return res.send({ok: false, msg: "Produto não encontrado."});
    }

    return res.send({ok: true, produto: {
      id: p.COD_PROD,
      nome: p.NOME_PROD,
      preco: p.VALOR_UNI_PROD,
      imagem: p.IMAGEM_PROD || "/imgs/sem-foto.jpg",
      unidade: p.UNI_MEDIDA_PROD
    }});
  }
}

module.exports = productController;
