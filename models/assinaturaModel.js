const Database = require("../database/database");

class AssinaturaModel { // cod_ass
    #COD_PESSOA;
    #COD_PLANO;
    #COD_ASS;
    #STATUS_ASS;
    #VENC_ASS;

    constructor(cod_pessoa, cod_plano, cod_ass, status, vencimento) {
        this.#COD_PESSOA = cod_pessoa;
        this.#COD_PLANO = cod_plano;
        this.#COD_ASS = cod_ass;
        this.#STATUS_ASS = status;
        this.#VENC_ASS = vencimento;
    }

    get COD_ASS() {
        return this.#COD_ASS;
    }

    set COD_ASS(value) {
        this.#COD_ASS = value;
    }

    get COD_PESSOA() {
        return this.#COD_PESSOA;
    }

    set COD_PESSOA(value) {
        this.#COD_PESSOA = value;
    }

    get COD_PLANO() {
        return this.#COD_PLANO;
    }
    set COD_PLANO(value) {
        this.#COD_PLANO = value;
    }

    get STATUS_ASS() {
        return this.#STATUS_ASS;
    }

    set STATUS_ASS(value) {
        this.#STATUS_ASS = value;
    }

    get VENC_ASS() {
        return this.#VENC_ASS;
    }

    set VENC_ASS(value) {
        this.#VENC_ASS = value;
    }

    async cadastrarAssinatura() {
        let sql = "INSERT INTO ASSINATURA (COD_PESSOA, COD_PLANO, STATUS_ASS, VENC_ASS) VALUES (?, ?, ?, ?)";
        let values = [this.#COD_PESSOA, this.#COD_PLANO, this.#STATUS_ASS, this.#VENC_ASS];
        let banco = new Database();
        let result = await banco.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async listarAssinaturas(filtros = null) {
        let banco = new Database();

        if (filtros) {
            // Uma assinatura pode vencer antes da atualização do status cadastrado.
            const situacao = `CASE WHEN A.STATUS_ASS = 'Ativa' AND A.VENC_ASS < CURDATE()
                                   THEN 'Vencida' ELSE A.STATUS_ASS END`;
            let sql = `
                SELECT A.COD_PESSOA, PF.NOME_PF, PL.NOME_PLANO, ${situacao} AS SITUACAO,
                    DATE_FORMAT(A.VENC_ASS, '%d/%m/%Y') AS VENCIMENTO
                FROM ASSINATURA A
                INNER JOIN PESSOA_FISICA PF ON PF.COD_PESSOA = A.COD_PESSOA
                INNER JOIN PLANO PL ON PL.COD_PLANO = A.COD_PLANO
                WHERE 1 = 1
            `;
            const valores = [];
            if (filtros.inicio) {
                sql += " AND A.VENC_ASS >= ?";
                valores.push(filtros.inicio);
            }
            if (filtros.fim) {
                sql += " AND A.VENC_ASS < DATE_ADD(?, INTERVAL 1 DAY)";
                valores.push(filtros.fim);
            }
            if (filtros.plano) {
                sql += " AND A.COD_PLANO = ?";
                valores.push(filtros.plano);
            }
            if (filtros.status) {
                sql += ` AND ${situacao} = ?`;
                valores.push(filtros.status);
            }
            if (filtros.ativos === "1" || filtros.proximoVencimento === "1") {
                sql += " AND A.STATUS_ASS = 'Ativa' AND A.VENC_ASS >= CURDATE()";
            }
            if (filtros.proximoVencimento === "1") {
                sql += " AND A.VENC_ASS < DATE_ADD(CURDATE(), INTERVAL 31 DAY)";
            }
            sql += " ORDER BY A.VENC_ASS, PF.NOME_PF, A.COD_PESSOA";
            return banco.ExecutaComando(sql, valores);
        }

        let sql = "SELECT * FROM ASSINATURA";
        let linhas = await banco.ExecutaComando(sql);
        let lista = [];

        for (let i = 0; i < linhas.length; i++) {
            let linha = linhas[i];
            let assinatura = new AssinaturaModel(linha["COD_PESSOA"], linha["COD_PLANO"], linha["COD_ASS"], linha["STATUS_ASS"], linha["VENC_ASS"]);
            
            lista.push(assinatura);
        }

        return lista;
    }

    async atualizarAssinatura() {
        let sql = "UPDATE ASSINATURA SET COD_PLANO = ?, STATUS_ASS = ?, VENC_ASS = ? WHERE COD_PESSOA = ?";
        let values = [this.#COD_PLANO, this.#STATUS_ASS, this.#VENC_ASS, this.#COD_PESSOA];
        let banco = new Database();
        let result = await banco.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async excluirAssinatura(id) {
        let sql = "DELETE FROM ASSINATURA WHERE COD_PESSOA = ?";
        let values = [id];
        let banco = new Database();
        let result = await banco.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async obterAssinaturaId(id) {
        let sql = `
            SELECT COD_PESSOA, COD_PLANO, COD_ASS,
                CASE WHEN STATUS_ASS = 'Ativa' AND VENC_ASS < CURDATE()
                     THEN 'Vencida' ELSE STATUS_ASS END AS STATUS_ASS,
                DATE_FORMAT(VENC_ASS, '%Y-%m-%d') AS VENC_ASS
            FROM ASSINATURA
            WHERE COD_PESSOA = ?
            ORDER BY (ASSINATURA.STATUS_ASS = 'Ativa' AND ASSINATURA.VENC_ASS >= CURDATE()) DESC,
                COD_ASS DESC
            LIMIT 1
        `;
        let values = [id];
        let banco = new Database();
        let linhas = await banco.ExecutaComando(sql, values);

        if (linhas.length > 0) {
            let linha = linhas[0];
            let assinatura = new AssinaturaModel(linha["COD_PESSOA"], linha["COD_PLANO"], linha["COD_ASS"], linha["STATUS_ASS"], linha["VENC_ASS"]);

            return assinatura;
        }

        return null;
    }
}

module.exports = AssinaturaModel;
