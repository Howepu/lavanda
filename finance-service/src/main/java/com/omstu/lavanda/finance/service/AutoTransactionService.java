package com.omstu.lavanda.finance.service;

import com.omstu.lavanda.finance.dto.event.*;
import com.omstu.lavanda.finance.model.*;

import java.math.BigDecimal;
import java.util.List;

public interface AutoTransactionService {
    
    Transaction createIncomeFromOrder(OrderEvent orderEvent);
    
    Transaction createExpenseFromProcurement(ProcurementEvent procurementEvent);
    
    Transaction createExpenseFromInventoryWriteOff(InventoryWriteOffEvent writeOffEvent);
    
    List<Transaction> createTransactionsFromOrderItems(OrderEvent orderEvent);
    
    void cancelTransactionsForOrder(Long orderId);
    
    Category getOrCreateCategory(String name, TransactionType type, String code);
}
