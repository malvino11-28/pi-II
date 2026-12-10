const Database = require("../database/database");

class ContasPagarModel {
    #COD_COMPRA;
    #DATA_VENC_CP;
    #DATA_PGTO_CP;
    #VALOR_CP;
    #STATUS_CP;
    #NUM_PARC_CP;

    constructor(codCompra, dataVencimento, dataPagamento, valor, status, numParcela) {
        this.#COD_COMPRA = codCompra;
        this.#DATA_VENC_CP = dataVencimento;
        this.#DATA_PGTO_CP = dataPagamento;
        this.#VALOR_CP = valor;
        this.#STATUS_CP = status;
        this.#NUM_PARC_CP = numParcela;
    }

    async cadastrarParcela(banco = new Database()) {
        let sql = `
            INSERT INTO CONTAS_PAGAR
                (COD_COMPRA, DATA_VENC_CP, DATA_PGTO_CP, VALOR_CP, STATUS_CP, NUM_PARC_CP)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        let valores = [
            this.#COD_COMPRA,
            this.#DATA_VENC_CP,
            this.#DATA_PGTO_CP,
            this.#VALOR_CP,
            this.#STATUS_CP,
            this.#NUM_PARC_CP
        ];

        let salva = await banco.ExecutaComandoNonQuery(sql, valores);

        return salva;
    }

    async listarParcelas(codCompra) {
        let sql = `
            SELECT NUM_PARC_CP, VALOR_CP,
                DATE_FORMAT(DATA_VENC_CP, '%d/%m/%Y') AS VENCIMENTO,
                DATE_FORMAT(DATA_PGTO_CP, '%d/%m/%Y') AS DATA_PAGAMENTO,
                CASE
                    WHEN STATUS_CP = 'PAGO' OR (STATUS_CP IS NULL AND DATA_PGTO_CP IS NOT NULL) THEN 'Paga'
                    WHEN DATA_VENC_CP < CURDATE() THEN 'Vencida'
                    ELSE 'Em aberto'
                END AS SITUACAO
            FROM CONTAS_PAGAR
            WHERE COD_COMPRA = ?
            ORDER BY NUM_PARC_CP
        `;

        let banco = new Database();
        return banco.ExecutaComando(sql, [codCompra]);
    }
}

module.exports = ContasPagarModel;
