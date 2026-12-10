const Database = require("../database/database");

const db = new Database();

class ItemPedidoModel {
    #COD_PED;
    #COD_PROD;
    #COD_LOTE;
    #QTD_PROD;
    #VALOR_UNI;

    get COD_PED() { return this.#COD_PED; }
    set COD_PED(v) { this.#COD_PED = v; }

    get COD_PROD() { return this.#COD_PROD; }
    set COD_PROD(v) { this.#COD_PROD = v; }

    get COD_LOTE() { return this.#COD_LOTE; }
    set COD_LOTE(v) { this.#COD_LOTE = v; }

    get QTD_PROD() { return this.#QTD_PROD; }
    set QTD_PROD(v) { this.#QTD_PROD = v; }

    get VALOR_UNI() { return this.#VALOR_UNI; }
    set VALOR_UNI(v) { this.#VALOR_UNI = v; }

    constructor(idPed, idProd, idLote, qtdProd, valorUni) {
        this.#COD_PED = idPed;
        this.#COD_PROD = idProd;
        this.#COD_LOTE = idLote;
        this.#QTD_PROD = qtdProd;
        this.#VALOR_UNI = valorUni;
    }

    async salvarItemPedido(banco = db) {
        let sql = "INSERT INTO ITEM_PEDIDO (COD_PED, COD_PROD, COD_LOTE, QTD_PROD, VALOR_UNI) VALUES (?, ?, ?, ?, ?)";

        let values = [
            this.#COD_PED,
            this.#COD_PROD,
            this.#COD_LOTE,
            this.#QTD_PROD,
            this.#VALOR_UNI
        ];

        let result = await banco.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async listarItemPedido() {
        let sql = "SELECT * FROM ITEM_PEDIDO WHERE COD_PED = ?";
        let value = [this.#COD_PED];

        let rows = await db.ExecutaComando(sql, value);
        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let itemPedido = new ItemPedidoModel(
                row["COD_PED"],
                row["COD_PROD"],
                row["COD_LOTE"],
                row["QTD_PROD"],
                row["VALOR_UNI"]
            );

            lista.push(itemPedido);
        }

        return lista;
    }

    async atualizarItemPedido() {
        let sql = `
            UPDATE ITEM_PEDIDO
            SET COD_LOTE = ?,
                QTD_PROD = ?,
                VALOR_UNI = ?
            WHERE COD_PED = ? AND COD_PROD = ?
        `;

        let values = [
            this.#COD_LOTE,
            this.#QTD_PROD,
            this.#VALOR_UNI,
            this.#COD_PED,
            this.#COD_PROD
        ];

        let result = await db.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async excluirItemPedido(id) {
        let sql = "DELETE FROM ITEM_PEDIDO WHERE COD_PED = ?";
        let value = [id];

        let result = await db.ExecutaComandoNonQuery(sql, value);

        return result;
    }

    async listarItensAdmin(id) {
        let sql = `
            SELECT I.COD_PROD, I.COD_LOTE, I.QTD_PROD, I.VALOR_UNI,
                P.NOME_PROD, P.UNI_MEDIDA_PROD, L.NUM_LOTE
            FROM ITEM_PEDIDO I
            INNER JOIN PRODUTO P ON P.COD_PROD = I.COD_PROD
            INNER JOIN LOTE L ON L.COD_LOTE = I.COD_LOTE
                        AND L.COD_PROD = I.COD_PROD
            WHERE I.COD_PED = ?
            ORDER BY P.NOME_PROD, I.COD_PROD, I.COD_LOTE
        `;

        let value = [id];

        let result = await db.ExecutaComando(sql, value);

        return result;
    }
}

module.exports = ItemPedidoModel;