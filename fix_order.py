import sys

path = 'd:/lavanda/order-service/src/main/java/com/omstu/lavanda/order/service/impl/OrderServiceImpl.java'
try:
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()

    old1 = 'private final WebSocketNotificationService wsNotificationService;'
    new1 = old1 + '\n    private final com.omstu.lavanda.order.service.shift.ShiftService shiftService;'
    content = content.replace(old1, new1)

    old2 = 'Order savedOrder = orderRepository.save(order);'
    new2 = old2 + """
        try {
            com.omstu.lavanda.order.dto.shift.ShiftDto shift = shiftService.getCurrentShift();
            if (shift.isOpen()) {
                boolean isCash = "CASH".equalsIgnoreCase(order.getPaymentMethod());
                shiftService.incrementSales(shift.getId(), savedOrder.getFinalAmount(), isCash);
            }
        } catch (Exception e) {
            log.error("Failed to increment shift sales", e);
        }"""
    content = content.replace(old2, new2)

    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("DONE")
except Exception as e:
    print(e)
