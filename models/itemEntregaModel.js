const Database = require("../database/database");

const db = new Database();

class ItemEntregaModel {
    #COD_PROD;
    #COD_LOTE;
    #COD_ENT;
    #QTD_ENT;

    get COD_PROD() { return this.#COD_PROD; }
    set COD_PROD(v) { this.#COD_PROD = v; }

    get COD_LOTE() { return this.#COD_LOTE; }
    set COD_LOTE(v) { this.#COD_LOTE = v; }

    get COD_ENT() { return this.#COD_ENT; }
    set COD_ENT(v) { this.#COD_ENT = v; }

    get QTD_ENT() { return this.#QTD_ENT; }
    set QTD_ENT(v) { this.#QTD_ENT = v; }

    constructor(codProd, codLote, codEnt, qtdEnt) {
        this.#COD_PROD = codProd;
        this.#COD_LOTE = codLote;
        this.#COD_ENT = codEnt;
        this.#QTD_ENT = qtdEnt;
    }

    async cadastrarItemEntrega() {
        let sql = "INSERT INTO ITEM_ENTREGA (COD_PROD, COD_LOTE, COD_ENT, QTD_ENT) VALUES (?, ?, ?, ?)";

        let values = [
            this.#COD_PROD,
            this.#COD_LOTE,
            this.#COD_ENT,
            this.#QTD_ENT
        ];

        let result = await db.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async listarItemEntrega() {
        let sql = "SELECT * FROM ITEM_ENTREGA WHERE COD_ENT = ?";
        let value = [this.#COD_ENT];

        let rows = await db.ExecutaComando(sql, value);
        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let itemEntrega = new ItemEntregaModel(
                row["COD_PROD"],
                row["COD_LOTE"],
                row["COD_ENT"],
                row["QTD_ENT"]
            );

            lista.push(itemEntrega);
        }

        return lista;
    }

    async atualizarItemEntrega() {
        let sql = `
            UPDATE ITEM_ENTREGA
            SET QTD_ENT = ?
            WHERE COD_ENT = ?
                AND COD_PROD = ?
                AND COD_LOTE = ?
        `;

        let values = [
            this.#QTD_ENT,
            this.#COD_ENT,
            this.#COD_PROD,
            this.#COD_LOTE
        ];

        let result = await db.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async excluirItemEntrega(id) {
        let sql = "DELETE FROM ITEM_ENTREGA WHERE COD_ENT = ?";
        let value = [id];

        let result = await db.ExecutaComandoNonQuery(sql, value);

        return result;
    }
}

module.exports = ItemEntregaModel;