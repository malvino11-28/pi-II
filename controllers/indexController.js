const carregarCatalogo = require("../utils/catalogo");

class indexController {

    async rotaRaiz(req, res) {
        let catalogo = await carregarCatalogo();

        let destaques = [];
        let lancamentos = [];
        let promocoes = [];

        for (let i = 0; i < catalogo.lista.length; i++) {
            let item = catalogo.lista[i];

            if (item.disponivel) {
                destaques.push(item);
                lancamentos.push(item);

                if (item.precoPromocional !== null) {
                    promocoes.push(item);
                }
            }
        }

        lancamentos.sort((a, b) =>
            b.produto.COD_PROD - a.produto.COD_PROD
        );

        return res.render("home/index", {
            categorias: catalogo.categorias,
            destaques: destaques.slice(0, 4),
            lancamentos: lancamentos.slice(0, 4),
            promocoes: promocoes.slice(0, 4)
        });
    }
}

module.exports = indexController;