class cartController {
    async rotaCarrinho(req, res) {
        let cod = req.cookies.UserLogado;

        let formas = ["PIX", "Cartão", "Dinheiro"];

        return res.render("cart/carrinhoFinal", {
            formasPagamento: formas,
            usuario: cod
        });
    }
}

module.exports = cartController;