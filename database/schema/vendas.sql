-- Pedidos, entregas, compras, contas a pagar e descartes.
-- Executar depois de pessoas.sql e produto.sql.
-- Executar em um banco vazio, ou utilizar schema.sql em vez dos módulos.

-- ==========================================
-- PEDIDO
-- ==========================================

CREATE TABLE PEDIDO (
    COD_PED INT NOT NULL AUTO_INCREMENT,
    COD_PESSOA INT NOT NULL,
    DATA_PED DATE NOT NULL,
    TOTAL_PED DECIMAL(10,2) NOT NULL,
    COD_PROMO INT DEFAULT NULL,
    STATUS_PED ENUM('Pendente', 'Preparado', 'Saiu para entrega', 'Retirado', 'Cancelado') DEFAULT NULL,
    FORMA_REC_PED ENUM('PIX', 'Cartão', 'Dinheiro') NOT NULL,
    PRIMARY KEY (COD_PED),
    KEY fk_ped_pro (COD_PROMO),
    KEY fk_pedido_cli (COD_PESSOA),
    CONSTRAINT fk_ped_pro FOREIGN KEY (COD_PROMO) REFERENCES PROMOCAO (COD_PROMO),
    CONSTRAINT fk_pedido_cli FOREIGN KEY (COD_PESSOA) REFERENCES PESSOA (COD_PESSOA)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- ITEM_PEDIDO
-- ==========================================

CREATE TABLE ITEM_PEDIDO (
    COD_PED INT NOT NULL,
    COD_PROD INT NOT NULL,
    QTD_PROD DECIMAL(5,2) NOT NULL,
    VALOR_UNI DECIMAL(8,2) NOT NULL,
    COD_LOTE INT NOT NULL DEFAULT 1,
    PRIMARY KEY (COD_PED, COD_PROD),
    KEY fk_item_prod (COD_PROD),
    KEY fk_item_ped_lote (COD_LOTE),
    CONSTRAINT fk_item_ped FOREIGN KEY (COD_PED) REFERENCES PEDIDO (COD_PED),
    CONSTRAINT fk_item_ped_lote FOREIGN KEY (COD_LOTE) REFERENCES LOTE (COD_LOTE),
    CONSTRAINT fk_item_prod FOREIGN KEY (COD_PROD) REFERENCES PRODUTO (COD_PROD)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- ENTREGA
-- ==========================================

CREATE TABLE ENTREGA (
    COD_ENT INT NOT NULL AUTO_INCREMENT,
    COD_PED INT NOT NULL,
    COD_END INT NOT NULL,
    DATA_ENT DATE NOT NULL,
    STATUS_ENT ENUM('Pendente', 'Saiu para entrega', 'Cancelado') DEFAULT NULL,
    PRIMARY KEY (COD_ENT),
    KEY fk_ent_end (COD_END),
    KEY fk_ent_ped (COD_PED),
    CONSTRAINT fk_ent_end FOREIGN KEY (COD_END) REFERENCES ENDERECO (COD_END),
    CONSTRAINT fk_ent_ped FOREIGN KEY (COD_PED) REFERENCES PEDIDO (COD_PED)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- ITEM_ENTREGA
-- ==========================================

CREATE TABLE ITEM_ENTREGA (
    COD_PROD INT NOT NULL,
    COD_LOTE INT NOT NULL,
    COD_ENT INT NOT NULL,
    QTD_ENT DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (COD_ENT, COD_PROD, COD_LOTE),
    KEY fk_item_entrega_produto (COD_PROD),
    KEY fk_item_entrega_lote (COD_LOTE),
    CONSTRAINT fk_item_entrega_entrega FOREIGN KEY (COD_ENT) REFERENCES ENTREGA (COD_ENT),
    CONSTRAINT fk_item_entrega_lote FOREIGN KEY (COD_LOTE) REFERENCES LOTE (COD_LOTE),
    CONSTRAINT fk_item_entrega_produto FOREIGN KEY (COD_PROD) REFERENCES PRODUTO (COD_PROD)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- COMPRA
-- ==========================================

CREATE TABLE COMPRA (
    COD_COMPRA INT NOT NULL AUTO_INCREMENT,
    DATA_COMPRA DATE NOT NULL,
    VALOR_TOTAL_COMPRA DECIMAL(12,2) NOT NULL,
    COD_PESSOA INT NOT NULL,
    STATUS_COMPRA ENUM('Pendente', 'Concluída') NOT NULL DEFAULT 'Pendente',
    PRIMARY KEY (COD_COMPRA),
    KEY fk_comp_juridica (COD_PESSOA),
    CONSTRAINT fk_comp_juridica FOREIGN KEY (COD_PESSOA) REFERENCES PESSOA_JURIDICA (COD_PESSOA)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- ITEM_COMPRA
-- ==========================================

CREATE TABLE ITEM_COMPRA (
    COD_COMPRA INT NOT NULL,
    COD_PROD INT NOT NULL,
    COD_LOTE INT NOT NULL,
    QUANT_PROD DECIMAL(10,2) NOT NULL,
    VALOR_UNI_PROD DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (COD_COMPRA, COD_PROD),
    KEY fk_comp_prod (COD_PROD),
    KEY idx_item_compra_lote (COD_LOTE),
    CONSTRAINT fk_comp_item FOREIGN KEY (COD_COMPRA) REFERENCES COMPRA (COD_COMPRA),
    CONSTRAINT fk_comp_prod FOREIGN KEY (COD_PROD) REFERENCES PRODUTO (COD_PROD),
    CONSTRAINT fk_item_compra_lote FOREIGN KEY (COD_LOTE) REFERENCES LOTE (COD_LOTE)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- CONTAS_PAGAR
-- ==========================================

CREATE TABLE CONTAS_PAGAR (
    COD_COMPRA INT NOT NULL,
    DATA_VENC_CP DATE NOT NULL,
    DATA_PGTO_CP DATE DEFAULT NULL,
    VALOR_CP DECIMAL(12,2) NOT NULL,
    STATUS_CP ENUM('PAGO', 'PENDENTE') DEFAULT NULL,
    NUM_PARC_CP INT NOT NULL,
    PRIMARY KEY (COD_COMPRA, NUM_PARC_CP),
    CONSTRAINT fk_cp_comp FOREIGN KEY (COD_COMPRA) REFERENCES COMPRA (COD_COMPRA)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- DESCARTE
-- ==========================================

CREATE TABLE DESCARTE (
    COD_DESC INT NOT NULL AUTO_INCREMENT,
    COD_PESSOA INT NOT NULL,
    DATA_DESC DATE NOT NULL,
    PRIMARY KEY (COD_DESC),
    KEY fk_desc_fun (COD_PESSOA),
    CONSTRAINT fk_desc_fun FOREIGN KEY (COD_PESSOA) REFERENCES PESSOA_FISICA (COD_PESSOA)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- ITEM_DESC
-- ==========================================

CREATE TABLE ITEM_DESC (
    COD_DESC INT NOT NULL,
    COD_PROD INT NOT NULL,
    COD_LOTE INT NOT NULL,
    QTD_DESC DECIMAL(12,2) NOT NULL,
    MOTIVO_DESC TEXT NOT NULL,
    PRIMARY KEY (COD_DESC, COD_PROD, COD_LOTE),
    KEY fk_item_desc_prod (COD_PROD),
    KEY fk_item_desc_lote (COD_LOTE),
    CONSTRAINT fk_item_desc FOREIGN KEY (COD_DESC) REFERENCES DESCARTE (COD_DESC),
    CONSTRAINT fk_item_desc_lote FOREIGN KEY (COD_LOTE) REFERENCES LOTE (COD_LOTE),
    CONSTRAINT fk_item_desc_prod FOREIGN KEY (COD_PROD) REFERENCES PRODUTO (COD_PROD)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
