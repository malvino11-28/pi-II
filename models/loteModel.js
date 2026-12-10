const Database = require("../database/database");

const db = new Database();

class LoteModel {
    #COD_LOTE;
    #COD_PROD;
    #NUM_LOTE;
    #DATA_FAB_LOTE;
    #DATA_VENC_LOTE;
    #EST_LOTE;

    constructor(id, idProd, numLote, dataFab, dataVenc, estoque) {
        this.#COD_LOTE = id;
        this.#COD_PROD = idProd;
        this.#NUM_LOTE = numLote;
        this.#DATA_FAB_LOTE = dataFab;
        this.#DATA_VENC_LOTE = dataVenc;
        this.#EST_LOTE = estoque;
    }

    get COD_LOTE() { return this.#COD_LOTE; }
    set COD_LOTE(v) { this.#COD_LOTE = v; }

    get COD_PROD() { return this.#COD_PROD; }
    set COD_PROD(v) { this.#COD_PROD = v; }

    get NUM_LOTE() { return this.#NUM_LOTE; }
    set NUM_LOTE(v) { this.#NUM_LOTE = v; }

    get DATA_FAB_LOTE() { return this.#DATA_FAB_LOTE; }
    set DATA_FAB_LOTE(v) { this.#DATA_FAB_LOTE = v; }

    get DATA_VENC_LOTE() { return this.#DATA_VENC_LOTE; }
    set DATA_VENC_LOTE(v) { this.#DATA_VENC_LOTE = v; }

    get EST_LOTE() { return this.#EST_LOTE; }
    set EST_LOTE(v) { this.#EST_LOTE = v; }

    async listarLotesDisponiveis(idProduto) {
        let sql = `
            SELECT * FROM LOTE
            WHERE COD_PROD = ?
                AND EST_LOTE > 0
                AND DATA_VENC_LOTE >= CURDATE()
            ORDER BY DATA_VENC_LOTE ASC, COD_LOTE ASC
        `;

        let values = [idProduto];

        let linhas = await db.ExecutaComando(sql, values);

        return linhas;
    }

    async adicionarEstoque(idLote, idProduto, quantidade, banco = db) {
        let sql = `
            UPDATE LOTE L
            INNER JOIN PRODUTO P ON P.COD_PROD = L.COD_PROD
            SET L.EST_LOTE = L.EST_LOTE + ?,
                P.QTD_PROD = P.QTD_PROD + ?
            WHERE L.COD_LOTE = ?
                AND L.COD_PROD = ?
                AND ? > 0
        `;

        let values = [
            quantidade,
            quantidade,
            idLote,
            idProduto,
            quantidade
        ];

        let result = await banco.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async baixarEstoque(idLote, quantidade, codPromo = null, valorPromo = null, tudo = false, banco = db) {
        let sql;
        let values;

        if (codPromo != null) {
            sql = `
                UPDATE LOTE L
                INNER JOIN PRODUTO P ON P.COD_PROD = L.COD_PROD
                INNER JOIN ITEM_PROMO I ON I.COD_LOTE = L.COD_LOTE
                    AND I.COD_PROD = L.COD_PROD
                INNER JOIN PROMOCAO PR ON PR.COD_PROMO = I.COD_PROMO
                SET L.EST_LOTE = L.EST_LOTE - ?,
                    P.QTD_PROD = P.QTD_PROD - ?,
                    I.QTD_PROMO = I.QTD_PROMO - ?
                WHERE L.COD_LOTE = ?
                    AND I.COD_PROMO = ?
                    AND I.VALOR_PROMO = ?
                    AND L.EST_LOTE >= ?
                    AND P.QTD_PROD >= ?
                    AND I.QTD_PROMO >= ?
                    AND ? > 0
                    AND L.DATA_VENC_LOTE >= CURDATE()
                    AND CURDATE() BETWEEN
                        PR.DATA_INIC_PROMO AND PR.DATA_FIM_PROMO
            `;

            values = [
                quantidade,
                quantidade,
                quantidade,
                idLote,
                codPromo,
                valorPromo,
                quantidade,
                quantidade,
                quantidade,
                quantidade
            ];
        } else {
            sql = `
                UPDATE LOTE L
                INNER JOIN PRODUTO P ON P.COD_PROD = L.COD_PROD
                SET L.EST_LOTE = L.EST_LOTE - ?,
                    P.QTD_PROD = P.QTD_PROD - ?
                WHERE L.COD_LOTE = ?
                    AND L.EST_LOTE >= ?
                    AND P.QTD_PROD >= ?
                    AND ? > 0
                    AND L.DATA_VENC_LOTE >= CURDATE()
            `;
            values = [
                quantidade,
                quantidade,
                idLote,
                quantidade,
                quantidade,
                quantidade
            ];
            
            if (tudo) {
                sql = `
                    UPDATE LOTE L
                    INNER JOIN PRODUTO P
                        ON P.COD_PROD = L.COD_PROD
                    LEFT JOIN ITEM_PROMO I
                        ON I.COD_LOTE = L.COD_LOTE
                        AND I.COD_PROD = L.COD_PROD
                    SET L.EST_LOTE = 0,
                        P.QTD_PROD = P.QTD_PROD - ?,
                        I.QTD_PROMO = 0
                    WHERE L.COD_LOTE = ?
                        AND L.EST_LOTE = ?
                        AND P.QTD_PROD >= ?
                        AND ? > 0
                `;

                values = [
                    quantidade,
                    idLote,
                    quantidade,
                    quantidade,
                    quantidade
                ];
            }
        }

        let result = await banco.ExecutaComandoNonQuery(sql, values);

        return result;
    }

    async obterLoteId(id) {
        let sql = `
            SELECT COD_LOTE, COD_PROD, NUM_LOTE,
                DATE_FORMAT(DATA_FAB_LOTE, '%Y-%m-%d') AS DATA_FAB_LOTE,
                DATE_FORMAT(DATA_VENC_LOTE, '%Y-%m-%d') AS DATA_VENC_LOTE,
                EST_LOTE,
                DATA_VENC_LOTE < CURDATE() AS VENCIDO
            FROM LOTE
            WHERE COD_LOTE = ?
        `;
        let values = [id];

        let linhas = await db.ExecutaComando(sql, values);

        if (linhas.length > 0) {
            let linha = linhas[0];

            let lote = new LoteModel(
                linha["COD_LOTE"],
                linha["COD_PROD"],
                linha["NUM_LOTE"],
                linha["DATA_FAB_LOTE"],
                linha["DATA_VENC_LOTE"],
                linha["EST_LOTE"]
            );
            lote.VENCIDO = linha["VENCIDO"];
            return lote;
        }

        return null;
    }

    async cadastrarLote(banco = db) {
        let sql = `
            INSERT INTO LOTE
                (COD_PROD, NUM_LOTE, DATA_FAB_LOTE,
                 DATA_VENC_LOTE, EST_LOTE)
            VALUES (?, ?, ?, ?, ?)
        `;

        let values = [
            this.#COD_PROD,
            this.#NUM_LOTE,
            this.#DATA_FAB_LOTE,
            this.#DATA_VENC_LOTE,
            this.#EST_LOTE
        ];

        this.#COD_LOTE = await banco.ExecutaComandoLastInserted(
            sql, values
        );

        if (this.#COD_LOTE > 0) {
            let sqlProduto = `
                UPDATE PRODUTO P
                SET QTD_PROD = (
                    SELECT COALESCE(SUM(L.EST_LOTE), 0)
                    FROM LOTE L
                    WHERE L.COD_PROD = P.COD_PROD
                )
                WHERE P.COD_PROD = ?
            `;

            let valuesProduto = [this.#COD_PROD];

            await banco.ExecutaComandoNonQuery(
                sqlProduto, valuesProduto
            );

            return true;
        }

        return false;
    }

    async listarLoteProduto(idProduto) {
        let sql = `
            SELECT COD_LOTE, COD_PROD, NUM_LOTE,
                DATE_FORMAT(DATA_FAB_LOTE, '%Y-%m-%d') AS DATA_FAB_LOTE,
                DATE_FORMAT(DATA_VENC_LOTE, '%Y-%m-%d') AS DATA_VENC_LOTE,
                EST_LOTE
            FROM LOTE
            WHERE COD_PROD = ?
        `;
        let values = [idProduto];

        let result = await db.ExecutaComando(sql, values);

        return result;
    }

    async atualizarLote() {
        let sql = `
            UPDATE LOTE
            SET NUM_LOTE = ?,
                DATA_FAB_LOTE = ?,
                DATA_VENC_LOTE = ?,
                EST_LOTE = ?
            WHERE COD_LOTE = ? AND COD_PROD = ?
        `;

        let values = [
            this.#NUM_LOTE,
            this.#DATA_FAB_LOTE,
            this.#DATA_VENC_LOTE,
            this.#EST_LOTE,
            this.#COD_LOTE,
            this.#COD_PROD
        ];

        let result = await db.ExecutaComandoNonQuery(sql, values);

        if (result) {
            let sqlProduto = `
                UPDATE PRODUTO P
                SET QTD_PROD = (
                    SELECT COALESCE(SUM(L.EST_LOTE), 0)
                    FROM LOTE L
                    WHERE L.COD_PROD = P.COD_PROD
                )
                WHERE P.COD_PROD = ?
            `;

            let valuesProduto = [this.#COD_PROD];

            await db.ExecutaComandoNonQuery(
                sqlProduto, valuesProduto
            );

            return true;
        }

        return false;
    }

    async excluirLote(id) {
        let lote = await this.obterLoteId(id);

        if (!lote) {
            return false;
        }

        let sql = "DELETE FROM LOTE WHERE COD_LOTE = ?";
        let values = [id];

        let result = await db.ExecutaComandoNonQuery(sql, values);

        if (result) {
            let sqlProduto = `
                UPDATE PRODUTO P
                SET QTD_PROD = (
                    SELECT COALESCE(SUM(L.EST_LOTE), 0)
                    FROM LOTE L
                    WHERE L.COD_PROD = P.COD_PROD
                )
                WHERE P.COD_PROD = ?
            `;

            let valuesProduto = [lote.COD_PROD];

            await db.ExecutaComandoNonQuery(
                sqlProduto, valuesProduto
            );

            return true;
        }

        return false;
    }
}

module.exports = LoteModel;