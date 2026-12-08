const EnderecoModel = require("../models/enderecoModel");

class cartController {
    async rotaCarrinho(req, res) {
        let cod = req.cliente.COD_PESSOA;

        let formas = ["PIX", "Cartão", "Dinheiro"];

        let enderecoModel = new EnderecoModel();
        let enderecos = await enderecoModel.listarEnderecosCliente(cod);

        return res.render("cart/carrinhoFinal", {
            formasPagamento: formas,
            usuario: cod,
            enderecos: enderecos
        });
    }
}

module.exports = cartController;