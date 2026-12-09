const Database = require("../database/database");
const PessoaModel = require("./pessoaModel");

class PessoaJuridicaModel extends PessoaModel {

    #CNPJ_PJ;
    #RAZAO_PJ;
    #NOME_FAN_PJ;

    constructor(cod, cnpj, razao, nomeFantasia, email, telefone) {
        super(cod, email, telefone);

        this.#CNPJ_PJ = cnpj;
        this.#RAZAO_PJ = razao;
        this.#NOME_FAN_PJ = nomeFantasia;
    }

    get CNPJ_PJ() {
        return this.#CNPJ_PJ;
    }

    set CNPJ_PJ(value) {
        this.#CNPJ_PJ = value;
    }

    get RAZAO_PJ() {
        return this.#RAZAO_PJ;
    }

    set RAZAO_PJ(value) {
        this.#RAZAO_PJ = value;
    }

    get NOME_FAN_PJ() {
        return this.#NOME_FAN_PJ;
    }

    set NOME_FAN_PJ(value) {
        this.#NOME_FAN_PJ = value;
    }

    async cadastrarPJ() {
        let banco = new Database();

        return banco.transacao(async conexao => {
            if (!await super.cadastrarP(conexao)) {
                return false;
            }

            let sql = "INSERT INTO PESSOA_JURIDICA (COD_PESSOA, CNPJ_PJ, RAZAO_PJ, NOME_FAN_PJ, EMAIL_PESSOA, TELEFONE_PESSOA) VALUES (?,?,?,?,?,?)";
            let values = [this.COD_PESSOA, this.#CNPJ_PJ, this.#RAZAO_PJ, this.#NOME_FAN_PJ, this.EMAIL_PESSOA, this.TELEFONE_PESSOA];

            return conexao.ExecutaComandoNonQuery(sql, values);
        });
    }

    async atualizarPJ() {

        let sql = "UPDATE PESSOA_JURIDICA SET CNPJ_PJ = ?, RAZAO_PJ = ?, NOME_FAN_PJ = ?, EMAIL_PESSOA = ?, TELEFONE_PESSOA = ? WHERE COD_PESSOA = ?";
        let values = [this.#CNPJ_PJ, this.#RAZAO_PJ, this.#NOME_FAN_PJ, this.EMAIL_PESSOA, this.TELEFONE_PESSOA, this.COD_PESSOA];

        let banco = new Database();
        let result = await banco.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async listarPJ(filtros = null, formato = null) {
        let banco = new Database();

        if (formato === "identificacao") {
            return await banco.ExecutaComando(`
                SELECT COD_PESSOA, RAZAO_PJ
                FROM PESSOA_JURIDICA
                ORDER BY RAZAO_PJ
            `);
        }

        if (filtros) {
            let sql = `
                SELECT F.COD_PESSOA, F.RAZAO_PJ, COUNT(C.COD_COMPRA) AS QTD_COMPRAS,
                    COALESCE(SUM(C.VALOR_TOTAL_COMPRA), 0) AS TOTAL_COMPRAS
                FROM PESSOA_JURIDICA F
                LEFT JOIN COMPRA C ON C.COD_PESSOA = F.COD_PESSOA
            `;
            const valores = [];
            // O período limita a contagem, inclusive para fornecedores com zero compras.
            if (filtros.inicio) {
                sql += " AND C.DATA_COMPRA >= ?";
                valores.push(filtros.inicio);
            }
            if (filtros.fim) {
                sql += " AND C.DATA_COMPRA < DATE_ADD(?, INTERVAL 1 DAY)";
                valores.push(filtros.fim);
            }
            if (filtros.fornecedor) {
                sql += " WHERE F.COD_PESSOA = ?";
                valores.push(filtros.fornecedor);
            }
            sql += " GROUP BY F.COD_PESSOA, F.RAZAO_PJ";
            if (filtros.quantidadeCompras != null && filtros.quantidadeCompras !== "") {
                sql += " HAVING QTD_COMPRAS = ?";
                valores.push(filtros.quantidadeCompras);
            }
            sql += " ORDER BY QTD_COMPRAS DESC, F.RAZAO_PJ, F.COD_PESSOA";
            return banco.ExecutaComando(sql, valores);
        }

        let sql = "SELECT * FROM PESSOA_JURIDICA";
        let linhas = await banco.ExecutaComando(sql);
        let lista = [];

        for (let i = 0; i < linhas.length; i++) {

            let linha = linhas[i];
            let pessoaJuridica = new PessoaJuridicaModel(linha["COD_PESSOA"], linha["CNPJ_PJ"], linha["RAZAO_PJ"], linha["NOME_FAN_PJ"], linha["EMAIL_PESSOA"], linha["TELEFONE_PESSOA"]);

            lista.push(pessoaJuridica);
        }

        return lista;
    }

    async excluirPJ(id) {
        let banco = new Database();

        return banco.transacao(async conexao => {
            let pessoa = await conexao.ExecutaComando(
                "SELECT COD_PESSOA FROM PESSOA WHERE COD_PESSOA = ? FOR UPDATE", [id]
            );

            if (!pessoa.length) {
                return false;
            }

            let excluiu = await conexao.ExecutaComandoNonQuery(
                "DELETE FROM PESSOA_JURIDICA WHERE COD_PESSOA = ?", [id]
            );

            if (!excluiu) {
                return false;
            }

            let vinculos = await conexao.ExecutaComando(
                `SELECT 1 FROM PESSOA_FISICA WHERE COD_PESSOA = ?
                 UNION ALL SELECT 1 FROM PEDIDO WHERE COD_PESSOA = ?
                 UNION ALL SELECT 1 FROM ASSINATURA WHERE COD_PESSOA = ? LIMIT 1`,
                [id, id, id]
            );

            if (!vinculos.length) {
                await conexao.ExecutaComandoNonQuery("DELETE FROM ENDERECO WHERE COD_PESSOA = ?", [id]);
                return conexao.ExecutaComandoNonQuery("DELETE FROM PESSOA WHERE COD_PESSOA = ?", [id]);
            }

            return true;
        });
    }

    async obterPorId(id) {

        let sql = "SELECT * FROM PESSOA_JURIDICA WHERE COD_PESSOA = ?";
        let value = [id];

        let banco = new Database();
        let linhas = await banco.ExecutaComando(sql, value);

        if (linhas.length > 0) {

            let linha = linhas[0];
            let pessoaJuridica = new PessoaJuridicaModel(linha["COD_PESSOA"], linha["CNPJ_PJ"], linha["RAZAO_PJ"], linha["NOME_FAN_PJ"], linha["EMAIL_PESSOA"], linha["TELEFONE_PESSOA"]);

            return pessoaJuridica;

        } else {

            return null;
        }
    }
}

module.exports = PessoaJuridicaModel;