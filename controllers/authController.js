const PessoaFisicaModel = require("../models/pessoaFisicaModel");
const EnderecoModel = require("../models/enderecoModel");

const {
    somenteNumeros,
    validarCPF,
    validarNomeCompleto,
    validarEmail,
    validarTelefone,
    validarSenha,
    validarDataNascimento
} = require("../utils/validacoes");

const estadosValidos = [
    "AC", "AL", "AP", "AM", "BA", "CE", "DF",
    "ES", "GO", "MA", "MT", "MS", "MG", "PA",
    "PB", "PR", "PE", "PI", "RJ", "RN", "RS",
    "RO", "RR", "SC", "SP", "SE", "TO"
];

class authController {

    async rotaLoginView(req, res) {
        res.render("auth/login", {
            mensagem: "",
            tipo_usuario: "cliente"
        });
    }

    async rotaLogin(req, res) {
        const { identificacao, senha, tipoLogin } = req.body || {};
        const ehFuncionario = tipoLogin === "funcionario";

        if (tipoLogin !== "cliente" && !ehFuncionario) {
            return res.render("auth/login", {
                mensagem: "Tipo de usuário inválido!",
                tipo_usuario: "cliente"
            });
        }

        if (typeof identificacao !== "string" || !identificacao.trim() ||
            typeof senha !== "string" || !senha) {
            return res.render("auth/login", {
                mensagem: ehFuncionario ? "Informe a matrícula e a senha." : "Informe o e-mail e a senha.",
                tipo_usuario: tipoLogin
            });
        }

        const usuario = identificacao.trim();
        const pessoa = new PessoaFisicaModel();
        const usuarioValidado = await pessoa.validar(
            ehFuncionario ? usuario : usuario.toLowerCase(),
            senha,
            tipoLogin
        );

        if (usuarioValidado) {
            res.cookie("UserLogado", usuarioValidado.COD_PESSOA);
            return res.redirect(ehFuncionario ? "/admin" : "/cliente");
        }

        return res.render("auth/login", {
            mensagem: ehFuncionario ? "Matrícula ou senha inválidos!" : "E-mail ou senha inválidos!",
            tipo_usuario: tipoLogin
        });
    }

    rotaLogout(req, res) {
        res.clearCookie("UserLogado");
        return res.redirect(303, "/login");
    }

    async rotaCadastroView(req, res) {
        res.render("auth/cadastro");
    }

    async rotaCadastro(req, res) {
        try {
            const erros = [];

            if (!validarNomeCompleto(req.body.nome)) {
                erros.push("Nome completo inválido.");
            }

            if (!validarCPF(req.body.cpf)) {
                erros.push("CPF inválido.");
            }

            if (!req.body.rg || req.body.rg.trim() === "") {
                erros.push("RG é obrigatório.");
            }

            if (!validarDataNascimento(req.body.dt_nasc)) {
                erros.push("Data de nascimento inválida.");
            }

            if (!validarEmail(req.body.email)) {
                erros.push("E-mail inválido.");
            }

            if (!validarTelefone(req.body.cel)) {
                erros.push("Celular inválido.");
            }

            if (!validarSenha(req.body.senha)) {
                erros.push("A senha deve ter ao menos 8 caracteres.");
            }

            if (req.body.senha !== req.body.confirmacao) {
                erros.push("Os campos de senha e confirmação devem ser iguais.");
            }

            if (!req.body.cep || !/^\d{5}-?\d{3}$/.test(req.body.cep.trim())) {
                erros.push("CEP inválido. Informe 8 dígitos.");
            }

            if (!req.body.rua || req.body.rua.trim() === "") {
                erros.push("Rua é obrigatória.");
            }

            if (!req.body.bairro || req.body.bairro.trim() === "") {
                erros.push("Bairro é obrigatório.");
            }

            if (!req.body.cidade || req.body.cidade.trim() === "") {
                erros.push("Cidade é obrigatória.");
            }

            if (!req.body.uf || !estadosValidos.includes(req.body.uf.trim().toUpperCase())) {
                erros.push("Selecione uma UF válida.");
            }

            if (erros.length > 0) {
                return res.status(400).send({ ok: false, erros });
            }

            const cliente = new PessoaFisicaModel(
                0,
                req.body.nome.trim(),
                somenteNumeros(req.body.cpf),
                req.body.rg.trim(),
                req.body.dt_nasc,
                req.body.email.trim().toLowerCase(),
                somenteNumeros(req.body.cel),
                req.body.senha
            );

            const clienteCadastro = await cliente.cadastrarPF();

            if (!clienteCadastro) {
                return res.status(500).send({
                    ok: false,
                    erros: ["Não foi possível cadastrar o cliente."]
                });
            }

            const endereco = new EnderecoModel(
                0,
                cliente.COD_PESSOA,
                req.body.rua.trim(),
                (req.body.num || "").trim(),
                req.body.bairro.trim(),
                (req.body.comp || "").trim(),
                req.body.cidade.trim(),
                req.body.uf.trim().toUpperCase(),
                somenteNumeros(req.body.cep)
            );

            const enderecoCadastro = await endereco.cadastrarEndereco();

            if (!enderecoCadastro) {
                return res.status(500).send({
                    ok: false,
                    erros: ["O cliente foi cadastrado, mas não foi possível salvar o endereço."]
                });
            }

            return res.send({ ok: true });

        } catch (erro) {
            console.error("Erro ao finalizar o cadastro");

            return res.status(500).send({
                ok: false,
                erros: ["Erro interno ao finalizar o cadastro."]
            });
        }
    }
}

module.exports = authController;