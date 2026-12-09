const planoModel = require('../models/planoModel');
const AssinaturaModel = require('../models/assinaturaModel');
const EnderecoModel = require('../models/enderecoModel');
const PedidoModel = require('../models/pedidoModel');
const ItemPedidoModel = require('../models/itemPedidoModel');

const estados = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

class clienteController {

    async rotaPedidosView(req, res) {
        let pedidos = await new PedidoModel().listarPedidosCliente(req.cliente.COD_PESSOA);
        let itens = new ItemPedidoModel();

        for (let pedido of pedidos) {
            pedido.itens = await itens.listarItensAdmin(pedido.COD_PED);
        }

        res.render('cliente/pedidos', {
            layout: 'layout/clienteLayout',
            pagina: 'pedidos',
            titulo: 'Meus pedidos',
            pedidos
        });
    }

    async rotaEnderecosView(req, res) {
        let enderecos = await new EnderecoModel().listarEnderecosCliente(req.cliente.COD_PESSOA);

        res.render('cliente/enderecos', {
            layout: 'layout/clienteLayout',
            pagina: 'enderecos',
            titulo: 'Endereços',
            enderecos,
            estados,
            mensagem: req.query.salvo === '1' ? 'Endereço salvo com sucesso!' : null,
            erro: null
        });
    }

    async rotaSalvarEndereco(req, res) {
        let codPessoa = req.cliente.COD_PESSOA;
        let { id = '', cep, rua, numero = '', complemento = '', bairro, cidade, uf } = req.body || {};

        if ([id, cep, rua, numero, complemento, bairro, cidade, uf].every(valor => typeof valor === 'string')) {
            let codEndereco = Number(id);
            cep = cep.trim();
            rua = rua.trim();
            numero = numero.trim();
            complemento = complemento.trim();
            bairro = bairro.trim();
            cidade = cidade.trim();
            uf = uf.trim().toUpperCase();

            if (Number.isInteger(codEndereco) && codEndereco >= 0 &&
                /^[0-9]{5}-?[0-9]{3}$/.test(cep) && rua && bairro && cidade &&
                rua.length <= 255 && bairro.length <= 255 && cidade.length <= 255 &&
                numero.length <= 25 && complemento.length <= 255 && estados.includes(uf)) {
                let endereco = new EnderecoModel(
                    codEndereco, codPessoa, rua, numero, bairro, complemento, cidade, uf, cep.replace('-', '')
                );

                let salvou = codEndereco
                    ? await endereco.atualizarEndereco()
                    : await endereco.cadastrarEndereco();

                if (salvou) {
                    return res.redirect(303, '/cliente/enderecos?salvo=1');
                }
            }
        }

        let enderecos = await new EnderecoModel().listarEnderecosCliente(codPessoa);
        return res.status(400).render('cliente/enderecos', {
            layout: 'layout/clienteLayout',
            pagina: 'enderecos',
            titulo: 'Endereços',
            enderecos,
            estados,
            mensagem: null,
            erro: 'Confira os dados e selecione um endereço da sua conta.'
        });
    }

    rotaAjudaView(req, res) {
        res.render('cliente/ajuda', {
            layout: 'layout/clienteLayout',
            pagina: 'ajuda',
            titulo: 'Preciso de ajuda'
        });
    }

    async rotaAreaClienteView(req, res) {
        let pedidos = await new PedidoModel().listarPedidosCliente(req.cliente.COD_PESSOA);
        let emAndamento = pedidos.filter(pedido =>
            ['Pendente', 'Preparado', 'Saiu para entrega'].includes(pedido.STATUS_PED)
        );
        res.render('cliente/area-cliente', {
            layout: 'layout/clienteLayout',
            pagina: 'inicio',
            titulo: 'Visão geral',
            quantidadePedidos: pedidos.length,
            quantidadeEmAndamento: emAndamento.length,
            ultimoPedido: pedidos[0]
        });
    }

    rotaAlterarDadosView(req, res) {
        res.render('cliente/alterar-dados', {
            layout: 'layout/clienteLayout',
            pagina: 'dados',
            titulo: 'Meus dados'
        });
    }

    rotaAlterarDados(req, res) {
        // Lógica para alterar os dados do cliente
        res.redirect('/cliente');
    }

    rotaAlterarSenhaView(req, res) {
        res.render('cliente/alterar-senha', {
            layout: 'layout/clienteLayout',
            pagina: 'senha',
            titulo: 'Alterar senha'
        });
    }

    rotaAlterarSenha(req, res) {
        // Lógica para alterar a senha do cliente
        res.redirect('/cliente');
    }

    async rotaAssinaturaView(req, res) {

        let plano = new planoModel();
        let listaPlanos = await plano.listarPlanos();

        res.render('cliente/assinatura', {
            layout: 'layout/clienteLayout',
            pagina: 'assinatura',
            titulo: 'Minha assinatura',

            planos: listaPlanos
        });
    }

    async rotaAssinarPlano(req, res) {
    try {
        if (!req.cliente) {
            return res.status(401).json({
                ok: false,
                mensagem: 'Faça login para assinar um plano.'
            });
        }

        let codPlano = Number(req.body.codPlano);
        let codPessoa = req.cliente.COD_PESSOA;

        if (!Number.isInteger(codPlano) || codPlano <= 0) {
            return res.status(400).json({
                ok: false,
                mensagem: 'Selecione um plano válido.'
            });
        }

        // Busca as informações reais do plano no banco.
        let plano = new planoModel();
        plano = await plano.obterPlanoId(codPlano);

        if (!plano) {
            return res.status(404).json({
                ok: false,
                mensagem: 'Plano não encontrado.'
            });
        }

        // Este método faz o cadastro inicial da assinatura.
        let assinatura = new AssinaturaModel();
        let existente = await assinatura.obterAssinaturaId(codPessoa);

        if (existente) {
            return res.status(409).json({
                ok: false,
                mensagem: 'Você já possui uma assinatura cadastrada.'
            });
        }

        let duracao = Number(plano.DURACAO_PLANO);

        if (!Number.isInteger(duracao) || duracao <= 0) {
            return res.status(400).json({
                ok: false,
                mensagem: 'O plano está com a duração inválida.'
            });
        }

        // Calcula o vencimento usando a duração em dias.
        let vencimento = new Date();
        vencimento.setDate(vencimento.getDate() + duracao);

        // Formato aceito pelo campo DATE do MySQL: AAAA-MM-DD.
        let ano = vencimento.getFullYear();
        let mes = String(vencimento.getMonth() + 1).padStart(2, '0');
        let dia = String(vencimento.getDate()).padStart(2, '0');

        let dataVencimento = `${ano}-${mes}-${dia}`;

        assinatura = new AssinaturaModel(
            codPessoa,
            plano.COD_PLANO,
            null,
            'Ativa',
            dataVencimento
        );

        let cadastrou = await assinatura.cadastrarAssinatura();

        if (!cadastrou) {
            return res.status(500).json({
                ok: false,
                mensagem: 'Não foi possível cadastrar a assinatura.'
            });
        }

        return res.status(201).json({
            ok: true,
            mensagem: 'Assinatura cadastrada com sucesso!'
        });

    } catch (erro) {
        console.error('Erro ao cadastrar assinatura:', erro);

        return res.status(500).json({
            ok: false,
            mensagem: 'Erro interno ao cadastrar a assinatura.'
        });
    }
}
}

module.exports = clienteController;
