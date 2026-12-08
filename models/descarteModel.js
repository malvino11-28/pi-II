const Database = require("../database/database");

class DescarteModel { //
    #COD_DESC;
    #COD_PESSOA; // saber o funcionário responsável pelo descarte
    #DATA_DESC;

    constructor(id, idPessoa, data) {
        this.#COD_DESC = id;
        this.#COD_PESSOA = idPessoa;
        this.#DATA_DESC = data;
    }

    get COD_DESC() { return this.#COD_DESC; }
    set COD_DESC(v) { this.#COD_DESC = v; }

    get COD_PESSOA() { return this.#COD_PESSOA; }
    set COD_PESSOA(v) { this.#COD_PESSOA = v; }

    get DATA_DESC() { return this.#DATA_DESC; }
    set DATA_DESC(v) { this.#DATA_DESC = v; }

    async cadastrarDescarte() {
    let sql = "INSERT INTO DESCARTE (COD_PESSOA, DATA_DESC) VALUES (?, CURDATE())";

    let valores = [this.#COD_PESSOA];
    let db = new Database();

    let codigo = await db.ExecutaComandoLastInserted(sql, valores);

    if (codigo) {
        this.#COD_DESC = codigo;
        return true;
    }

    return false;
}

    async listarDescartes(filtros = null) {
        let db = new Database();

        if (filtros) {
            let sql = `
                SELECT D.COD_DESC,
                    DATE_FORMAT(D.DATA_DESC, '%d/%m/%Y') AS DATA,
                    P.NOME_PROD, P.UNI_MEDIDA_PROD,
                    M.NOME_MAR, C.NOME_CAT, L.NUM_LOTE,
                    I.QTD_DESC, I.MOTIVO_DESC,
                    F.NOME_PF AS FUNCIONARIO
                FROM DESCARTE D
                INNER JOIN ITEM_DESC I ON I.COD_DESC = D.COD_DESC
                INNER JOIN PRODUTO P ON P.COD_PROD = I.COD_PROD
                INNER JOIN LOTE L ON L.COD_LOTE = I.COD_LOTE
                LEFT JOIN MARCA M ON M.COD_MAR = P.COD_MAR
                LEFT JOIN CATEGORIA C ON C.COD_CAT = P.COD_CAT
                LEFT JOIN PESSOA_FISICA F ON F.COD_PESSOA = D.COD_PESSOA
                WHERE 1 = 1
            `;

            let valores = [];

            if (filtros.inicio) {
                sql += " AND D.DATA_DESC >= ?";
                valores.push(filtros.inicio);
            }

            if (filtros.fim) {
                sql += " AND D.DATA_DESC <= ?";
                valores.push(filtros.fim);
            }

            if (filtros.marca) {
                sql += " AND P.COD_MAR = ?";
                valores.push(filtros.marca);
            }

            if (filtros.categoria) {
                sql += " AND P.COD_CAT = ?";
                valores.push(filtros.categoria);
            }

            if (filtros.produto) {
                sql += " AND P.COD_PROD = ?";
                valores.push(filtros.produto);
            }

            sql += `
                ORDER BY D.DATA_DESC DESC, D.COD_DESC DESC,
                    P.NOME_PROD, L.COD_LOTE
            `;

            return await db.ExecutaComando(sql, valores);
        }

        let sql = "SELECT * FROM DESCARTE";
        let linhas = await db.ExecutaComando(sql);
        let lista = [];

        for (let i = 0; i < linhas.length; i++) {
            let linha = linhas[i];
            let descarte = new DescarteModel(linha["COD_DESC"], linha["COD_PESSOA"], linha["DATA_DESC"]);
            
            lista.push(descarte);
        }

        return lista;
    }

    async atualizarDescarte() {
        let sql = "UPDATE DESCARTE SET COD_PESSOA = ?, DATA_DESC = ? WHERE COD_DESC = ?";
        let values = [this.#COD_PESSOA, this.#DATA_DESC, this.#COD_DESC];
        let db = new Database();
        let result = await db.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async excluirDescarte(id) {
        let sql = "DELETE FROM DESCARTE WHERE COD_DESC = ?";
        let values = [id];
        let db = new Database();
        let result = await db.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async obterDescarteId(id) {
        let sql = "SELECT * FROM DESCARTE WHERE COD_DESC = ?";
        let values = [id];
        let db = new Database();
        let linhas = await db.ExecutaComando(sql, values);

        if (linhas.length > 0) {
            let linha = linhas[0];
            let descarte = new DescarteModel(
                linha["COD_DESC"],
                linha["COD_PESSOA"],
                linha["DATA_DESC"]
            );

            return descarte;
        }

        return null;
    }
}

module.exports = DescarteModel;
