const Database = require("../database/database");

const db = new Database();

class PedidoModel {
    #COD_PED;
    #COD_PESSOA;
    #COD_PROMO;
    #STATUS_PED;
    #DATA_PED;
    #TOTAL_PED;
    #FORMA_REC_PED;

    get COD_PED() { return this.#COD_PED; }
    set COD_PED(v) { this.#COD_PED = v; }

    get COD_PESSOA() { return this.#COD_PESSOA; }
    set COD_PESSOA(v) { this.#COD_PESSOA = v; }

    get COD_PROMO() { return this.#COD_PROMO; }
    set COD_PROMO(v) { this.#COD_PROMO = v; }

    get STATUS_PED() { return this.#STATUS_PED; }
    set STATUS_PED(v) { this.#STATUS_PED = v; }

    get DATA_PED() { return this.#DATA_PED; }
    set DATA_PED(v) { this.#DATA_PED = v; }

    get TOTAL_PED() { return this.#TOTAL_PED; }
    set TOTAL_PED(v) { this.#TOTAL_PED = v; }

    get FORMA_REC_PED() { return this.#FORMA_REC_PED; }
    set FORMA_REC_PED(v) { this.#FORMA_REC_PED = v; }

    constructor(idPed, idPessoa, idPromo, status, data, formaRec, total) {
        this.#COD_PED = idPed;
        this.#COD_PESSOA = idPessoa;
        this.#COD_PROMO = idPromo;
        this.#STATUS_PED = status;
        this.#DATA_PED = data;
        this.#FORMA_REC_PED = formaRec;
        this.#TOTAL_PED = total;
    }

    async salvarPedido(banco = db) {
        let sql = "INSERT INTO PEDIDO (COD_PESSOA, COD_PROMO, STATUS_PED, FORMA_REC_PED, DATA_PED, TOTAL_PED) VALUES (?, ?, ?, ?, CURDATE(), ?)";

        let values = [
            this.#COD_PESSOA,
            this.#COD_PROMO,
            "Pendente",
            this.#FORMA_REC_PED,
            this.#TOTAL_PED
        ];

        let result = await banco.ExecutaComandoLastInserted(sql, values);

        if (result) {
            this.#COD_PED = result;
            return true;
        }
        return false;
    }

    async listarPedido() {
        let sql = "SELECT * FROM PEDIDO";

        let rows = await db.ExecutaComando(sql);
        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let pedido = new PedidoModel(
                row["COD_PED"],
                row["COD_PESSOA"],
                row["COD_PROMO"],
                row["STATUS_PED"],
                row["DATA_PED"],
                row["FORMA_REC_PED"],
                row["TOTAL_PED"]
            );

            lista.push(pedido);
        }

        return lista;
    }

    async obterPorId(id) {
        let sql = "SELECT * FROM PEDIDO WHERE COD_PED = ?";
        let values = [id];

        let rows = await db.ExecutaComando(sql, values);
        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let pedido = new PedidoModel(
                row["COD_PED"],
                row["COD_PESSOA"],
                row["COD_PROMO"],
                row["STATUS_PED"],
                row["DATA_PED"],
                row["FORMA_REC_PED"],
                row["TOTAL_PED"]
            );

            lista.push(pedido);
        }

        return lista;
    }

    async atualizarPedido() {
        let sql = `UPDATE PEDIDO SET
            COD_PESSOA = ?,
            COD_PROMO = ?,
            STATUS_PED = ?,
            FORMA_REC_PED = ?,
            DATA_PED = ?,
            TOTAL_PED = ?
            WHERE COD_PED = ?`;

        let values = [
            this.#COD_PESSOA,
            this.#COD_PROMO,
            this.#STATUS_PED,
            this.#FORMA_REC_PED,
            this.#DATA_PED,
            this.#TOTAL_PED,
            this.#COD_PED
        ];

        let result = await db.ExecutaComandoNonQuery(sql, values);
        return result;
    }

    async excluirPedido(id) {
        let sql = "DELETE FROM PEDIDO WHERE COD_PED = ?";
        let values = [id];

        let result = await db.ExecutaComandoNonQuery(sql, values);
        return result;
    }

    async listarPedidosCliente(idCliente) {
        let sql = `
            SELECT P.COD_PED, P.STATUS_PED, P.TOTAL_PED, P.FORMA_REC_PED,
                DATE_FORMAT(P.DATA_PED, '%d/%m/%Y') AS DATA,
                EXISTS (SELECT 1 FROM ENTREGA E WHERE E.COD_PED = P.COD_PED) AS TEM_ENTREGA
            FROM PEDIDO P
            WHERE P.COD_PESSOA = ?
            ORDER BY P.DATA_PED DESC, P.COD_PED DESC
        `;

        return db.ExecutaComando(sql, [idCliente]);
    }

    async listarPedidosAdmin(filtros = null, tipoRelatorio = "pedidos") {
        if (filtros && tipoRelatorio === "desempenho-comercial") {
            let sql = `
                SELECT DATE_FORMAT(P.DATA_PED, '%Y-%m') AS MES,
                    COUNT(*) AS QTD_PEDIDOS,
                    SUM(P.TOTAL_PED) AS TOTAL_PEDIDOS,
                    ROUND(AVG(P.TOTAL_PED), 2) AS TICKET_MEDIO
                FROM PEDIDO P
                WHERE P.STATUS_PED <> 'Cancelado'
                GROUP BY MES
                HAVING 1 = 1
            `;
            const valores = [];
            if (filtros.ticketMin != null && filtros.ticketMin !== "") {
                sql += " AND TICKET_MEDIO >= ?";
                valores.push(filtros.ticketMin);
            }
            if (filtros.ticketMax != null && filtros.ticketMax !== "") {
                sql += " AND TICKET_MEDIO <= ?";
                valores.push(filtros.ticketMax);
            }
            sql += " ORDER BY MES DESC";
            return db.ExecutaComando(sql, valores);
        }

        if (filtros && tipoRelatorio === "cancelamentos") {
            let sql = `
                SELECT P.COD_PED,
                    DATE_FORMAT(P.DATA_PED, '%d/%m/%Y') AS DATA,
                    F.NOME_PF AS CLIENTE, P.STATUS_PED, P.TOTAL_PED
                FROM PEDIDO P
                LEFT JOIN PESSOA_FISICA F ON F.COD_PESSOA = P.COD_PESSOA
                WHERE P.STATUS_PED = 'Cancelado'
            `;

            let valores = [];

            if (filtros.inicio) {
                sql += " AND P.DATA_PED >= ?";
                valores.push(filtros.inicio);
            }

            if (filtros.fim) {
                sql += " AND P.DATA_PED <= ?";
                valores.push(filtros.fim);
            }

            if (filtros.cliente) {
                sql += " AND P.COD_PESSOA = ?";
                valores.push(filtros.cliente);
            }

            sql += " ORDER BY P.DATA_PED DESC, P.COD_PED DESC";

            return await db.ExecutaComando(sql, valores);
        }

        if (filtros) {
            let sql = `
                SELECT P.COD_PED, P.STATUS_PED, P.TOTAL_PED,
                    DATE_FORMAT(P.DATA_PED, '%d/%m/%Y') AS DATA,
                    F.NOME_PF AS CLIENTE,
                    P.FORMA_REC_PED
                FROM PEDIDO P
                LEFT JOIN PESSOA_FISICA F ON F.COD_PESSOA = P.COD_PESSOA
                WHERE 1 = 1
            `;

            let valores = [];

            if (filtros.inicio) {
                sql += " AND P.DATA_PED >= ?";
                valores.push(filtros.inicio);
            }

            if (filtros.fim) {
                sql += " AND P.DATA_PED <= ?";
                valores.push(filtros.fim);
            }

            if (filtros.status) {
                sql += " AND P.STATUS_PED = ?";
                valores.push(filtros.status);
            }

            if (filtros.cliente) {
                sql += " AND P.COD_PESSOA = ?";
                valores.push(filtros.cliente);
            }

            if (filtros.recebimento) {
                sql += " AND P.FORMA_REC_PED = ?";
                valores.push(filtros.recebimento);
            }

            sql += " ORDER BY P.DATA_PED DESC, P.COD_PED DESC";

            return await db.ExecutaComando(sql, valores);
        }

        let sql = `
            SELECT P.COD_PED, P.COD_PESSOA, P.DATA_PED,
                P.STATUS_PED, P.TOTAL_PED,
                PF.NOME_PF AS NOME_CLIENTE,
                P.FORMA_REC_PED
            FROM PEDIDO P
            INNER JOIN PESSOA_FISICA PF ON PF.COD_PESSOA = P.COD_PESSOA
            ORDER BY P.DATA_PED DESC, P.COD_PED DESC
        `;

        let result = await db.ExecutaComando(sql);
        return result;
    }

    async obterPedidoAdmin(id) {
        let sql = `
            SELECT P.COD_PED, P.COD_PESSOA, P.DATA_PED,
                P.STATUS_PED, P.TOTAL_PED,
                PF.NOME_PF AS NOME_CLIENTE,
                PF.EMAIL_PESSOA, PF.TELEFONE_PESSOA,
                P.FORMA_REC_PED
            FROM PEDIDO P
            INNER JOIN PESSOA_FISICA PF ON PF.COD_PESSOA = P.COD_PESSOA
            WHERE P.COD_PED = ?
        `;

        let value = [id];

        let rows = await db.ExecutaComando(sql, value);
        return rows[0];
    }

    async atualizarStatusPedido(id, novoStatus, statusAtual) {
        let sql = "UPDATE PEDIDO SET STATUS_PED = ? WHERE COD_PED = ? AND STATUS_PED = ?";

        let values = [novoStatus, id, statusAtual];

        let result = await db.ExecutaComandoNonQuery(sql, values);
        return result;
    }

    async cancelarPedido(id, statusAtual) {
        if (statusAtual !== "Pendente" && statusAtual != "Preparado") {
            return false;
        }

        let sql = "SELECT COD_PROD, COD_LOTE, QTD_PROD FROM ITEM_PEDIDO WHERE COD_PED = ? ORDER BY COD_LOTE, COD_PROD";
        let value = [id];

        let itens = await db.ExecutaComando(sql, value);

        let sqlStatus = "UPDATE PEDIDO SET STATUS_PED = ? WHERE COD_PED = ? AND STATUS_PED = ?";
        let valuesStatus = ["Cancelado", id, statusAtual];

        let sqlLote = `
            UPDATE LOTE L
            INNER JOIN PRODUTO P ON P.COD_PROD = L.COD_PROD
            SET L.EST_LOTE = L.EST_LOTE + ?,
                P.QTD_PROD = P.QTD_PROD + ?
            WHERE L.COD_LOTE = ? AND L.COD_PROD = ?
        `;

        let sqlEntrega = "UPDATE ENTREGA SET STATUS_ENT = 'Cancelado' WHERE COD_PED = ?";

        let ok = 0;
        let resultL;

        for (let i = 0; i < itens.length; i++) {
            let qtd = Number(itens[i].QTD_PROD);

            if (!qtd || qtd <= 0) {
                return false;
            }
        }

        let resultP = await db.ExecutaComandoNonQuery(sqlStatus, valuesStatus);

        if (resultP) {
            for (let i = 0; i < itens.length; i++) {
                let item = itens[i];
                let qtd = Number(item.QTD_PROD);

                let valuesLote = [
                    qtd,
                    qtd,
                    item.COD_LOTE,
                    item.COD_PROD
                ];

                resultL = await db.ExecutaComandoNonQuery(sqlLote, valuesLote);

                if (resultL) {
                    ok++;
                } else {
                    return false;
                }
            }

            if (ok < itens.length) {
                return false;
            } else {
                await db.ExecutaComandoNonQuery(sqlEntrega, value);

                return true;
            }
        } else {
            return false;
        }
    }

    async retirarPedido(id) {
        let sql = "UPDATE PEDIDO SET STATUS_PED = 'Retirado' WHERE COD_PED = ? AND STATUS_PED = 'Preparado'";
        let value = [id];

        let result = await db.ExecutaComandoNonQuery(sql, value);

        return result;
    }

    async sairParaEntrega(id, idEntrega) {
        let sql = "UPDATE PEDIDO SET STATUS_PED = 'Saiu para entrega' WHERE COD_PED = ? AND STATUS_PED = 'Preparado'";
        let value = [id];

        let sqlEntrega = "UPDATE ENTREGA SET STATUS_ENT = 'Saiu para entrega' WHERE COD_ENT = ? AND COD_PED = ? AND STATUS_ENT = 'Pendente'";
        let valuesE = [idEntrega, id];

        let sqlItemEnt = `
            INSERT INTO ITEM_ENTREGA
                (COD_PROD, COD_LOTE, COD_ENT, QTD_ENT)
            SELECT COD_PROD, COD_LOTE, ?, QTD_PROD
            FROM ITEM_PEDIDO
            WHERE COD_PED = ?
        `;

        let valuesIE = [idEntrega, id];

        let resultP = await db.ExecutaComandoNonQuery(sql, value);

        if (!resultP) {
            return false;
        }

        let resultE = await db.ExecutaComandoNonQuery(sqlEntrega, valuesE);

        if (!resultE) {
            return false;
        }

        let resultIE = await db.ExecutaComandoNonQuery(sqlItemEnt, valuesIE);

        if (!resultIE) {
            return false;
        }

        return resultP && resultIE && resultE;
    }
}

module.exports = PedidoModel;