const Database = require("../database/database");

const db = new Database;

class ItemPromoModel {
    #COD_PROMO;
    #COD_PROD;
    #COD_LOTE;
    #VALOR_PROMO;
    #QTD_PROMO;



    get QTD_PROMO() { return this.#QTD_PROMO; }
    set QTD_PROMO(v) { this.#QTD_PROMO = v; }

    constructor(codPromo, codProd, codLote, valor, qtdPromo) {
        this.#COD_PROMO = codPromo;
        this.#COD_PROD = codProd;
        this.#COD_LOTE = codLote;
        this.#VALOR_PROMO = valor;
        this.#QTD_PROMO = qtdPromo;
    }

    async cadastrarItemPromo() {
        let sql = `
            INSERT INTO ITEM_PROMO
                (COD_PROMO, COD_PROD, COD_LOTE, VALOR_PROMO, QTD_PROMO)
            VALUES (?, ?, ?, ?, ?)
        `;

        let values = [
            this.#COD_PROMO,
            this.#COD_PROD,
            this.#COD_LOTE,
            this.#VALOR_PROMO,
            this.#QTD_PROMO
        ];

        let result = await db.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async listarItemPromo() {
        let sql = `SELECT I.*, P.NOME_PROD, L.NUM_LOTE
                FROM ITEM_PROMO I
                INNER JOIN PRODUTO P ON P.COD_PROD = I.COD_PROD
                INNER JOIN LOTE L ON L.COD_LOTE = I.COD_LOTE
                ORDER BY I.COD_PROMO, P.NOME_PROD, L.COD_LOTE`;
        
        let result = await db.ExecutaComando(sql);
        return result;
    }

    async excluirItemPromo(id) {
        let sql = "DELETE FROM ITEM_PROMO WHERE COD_LOTE = ?";
        let value = [id];

        let result = db.ExecutaComandoNonQuery(sql, value);
        return result;
    }

    async listarLotesVencPromocao() {
        let sql = `SELECT DATEDIFF(L.DATA_VENC_LOTE, CURDATE()) AS DIAS_VENCIMENTO, L.COD_LOTE, L.COD_PROD, L.NUM_LOTE, L.EST_LOTE, DATE_FORMAT(L.DATA_VENC_LOTE, '%Y-%m-%d') AS DATA_VENC_LOTE,
            P.NOME_PROD, P.VALOR_UNI_PROD, P.UNI_MEDIDA_PROD, P.COD_CAT, P.COD_MAR, C.NOME_CAT, M.NOME_MAR
            FROM LOTE L
            INNER JOIN PRODUTO P ON P.COD_PROD = L.COD_PROD
            INNER JOIN CATEGORIA C ON C.COD_CAT = P.COD_CAT
            INNER JOIN MARCA M ON M.COD_MAR = P.COD_MAR
                WHERE L.EST_LOTE > 0
                    AND L.DATA_VENC_LOTE >= CURDATE()
                    AND NOT EXISTS (
                        SELECT 1
                        FROM ITEM_PROMO I
                        WHERE I.COD_LOTE = L.COD_LOTE
                    )
        `;
        let result = await db.ExecutaComando(sql);
        return result;
    }

    async excluirPorPromocao(id) {
        let sql = "DELETE FROM ITEM_PROMO WHERE COD_PROMO = ?";
        let value = [id];

        let result = await db.ExecutaComandoNonQuery(sql, value);
        return result;
    }

    async obterValorVigente(idProd, idLote, quantidade) {
        let sql = `
            SELECT I.COD_PROMO, I.VALOR_PROMO, I.QTD_PROMO
            FROM ITEM_PROMO I
            INNER JOIN PROMOCAO P ON P.COD_PROMO = I.COD_PROMO
            INNER JOIN LOTE L ON L.COD_LOTE = I.COD_LOTE
                AND L.COD_PROD = I.COD_PROD
            WHERE I.COD_PROD = ?
                AND I.COD_LOTE = ?
                AND CURDATE() BETWEEN P.DATA_INIC_PROMO AND P.DATA_FIM_PROMO
                AND L.DATA_VENC_LOTE >= CURDATE()
                AND L.EST_LOTE >= ?
                AND I.QTD_PROMO >= ?
                AND I.QTD_PROMO > 0
        `;

        let values = [
            idProd,
            idLote,
            quantidade,
            quantidade
        ];

        let rows = await db.ExecutaComando(sql, values);

        if (rows.length > 0) {
            return rows[0];
        }

        return null;
    }
}

module.exports = ItemPromoModel;