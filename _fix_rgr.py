# -*- coding: utf-8 -*-
"""
Script to transform rgr.docx -> rgr_v2.docx
- Cut filler (obvious abbreviations, standard descriptions, methodology retelling)
- Add diagrams with proper context paragraphs
- Add code listings with explanatory text
- Add comparison table for analogs
- Expand ML section with technical depth
"""
import copy
import os
import sys
from docx import Document
from docx.shared import Inches, Pt, Cm
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

SRC = os.path.join(os.path.dirname(__file__), 'ргр.docx')
DST = os.path.join(os.path.dirname(__file__), 'ргр_v4.docx')
DIAGRAMS = os.path.join(os.path.dirname(__file__), 'docs', 'diagrams')

doc = Document(SRC)

# ============================================================
# HELPERS
# ============================================================

def log(msg):
    try:
        print(msg)
    except UnicodeEncodeError:
        print(msg.encode('ascii', 'replace').decode())


def find_para_idx(text_start, start=0):
    for i, p in enumerate(doc.paragraphs):
        if i < start:
            continue
        if p.text.strip().startswith(text_start):
            return i
    return -1


def delete_paragraph(para):
    para._element.getparent().remove(para._element)


def clear_set(para, text):
    for r in para.runs:
        r.text = ''
    if para.runs:
        para.runs[0].text = text
    else:
        para.add_run(text)


def insert_text_after(after_para, text):
    """Insert a new Normal paragraph with text after given paragraph. Returns the new element."""
    new_p = OxmlElement('w:p')
    # Copy pPr from after_para if exists (to inherit font/spacing)
    src_pPr = after_para._element.find(qn('w:pPr'))
    if src_pPr is not None:
        new_pPr = copy.deepcopy(src_pPr)
        # Remove heading style if any
        pStyle = new_pPr.find(qn('w:pStyle'))
        if pStyle is not None and pStyle.get(qn('w:val'), '').startswith('Heading'):
            new_pPr.remove(pStyle)
        new_p.append(new_pPr)

    r = OxmlElement('w:r')
    # Copy run props from after_para if exists
    if after_para.runs:
        src_rPr = after_para.runs[0]._element.find(qn('w:rPr'))
        if src_rPr is not None:
            new_rPr = copy.deepcopy(src_rPr)
            # Remove bold
            b = new_rPr.find(qn('w:b'))
            if b is not None:
                new_rPr.remove(b)
            r.append(new_rPr)

    t = OxmlElement('w:t')
    t.set(qn('xml:space'), 'preserve')
    t.text = text
    r.append(t)
    new_p.append(r)
    after_para._element.addnext(new_p)
    # Return the docx Paragraph object
    for p in doc.paragraphs:
        if p._element is new_p:
            return p
    return None


def insert_centered_text_after(after_para, text, font_size_pt=12):
    """Insert centered text (for captions)."""
    new_p = OxmlElement('w:p')
    pPr = OxmlElement('w:pPr')
    jc = OxmlElement('w:jc')
    jc.set(qn('w:val'), 'center')
    pPr.append(jc)
    # spacing
    sp = OxmlElement('w:spacing')
    sp.set(qn('w:before'), '120')
    sp.set(qn('w:after'), '120')
    pPr.append(sp)
    new_p.append(pPr)

    r = OxmlElement('w:r')
    rPr = OxmlElement('w:rPr')
    sz = OxmlElement('w:sz')
    sz.set(qn('w:val'), str(font_size_pt * 2))
    rPr.append(sz)
    szCs = OxmlElement('w:szCs')
    szCs.set(qn('w:val'), str(font_size_pt * 2))
    rPr.append(szCs)
    r.append(rPr)
    t = OxmlElement('w:t')
    t.set(qn('xml:space'), 'preserve')
    t.text = text
    r.append(t)
    new_p.append(r)
    after_para._element.addnext(new_p)
    for p in doc.paragraphs:
        if p._element is new_p:
            return p
    return None


def insert_image_after(after_para, image_path, width=Inches(5.5)):
    """Insert centered image paragraph after given paragraph."""
    new_p = OxmlElement('w:p')
    pPr = OxmlElement('w:pPr')
    jc = OxmlElement('w:jc')
    jc.set(qn('w:val'), 'center')
    pPr.append(jc)
    new_p.append(pPr)
    after_para._element.addnext(new_p)

    for p in doc.paragraphs:
        if p._element is new_p:
            if os.path.exists(image_path):
                run = p.add_run()
                run.add_picture(image_path, width=width)
            return p
    return None


def insert_code_block_after(after_para, code, caption):
    """Insert a code block (monospace) with caption after paragraph."""
    lines = code.strip().split('\n')
    prev = after_para

    for line in lines:
        new_p = OxmlElement('w:p')
        pPr = OxmlElement('w:pPr')
        sp = OxmlElement('w:spacing')
        sp.set(qn('w:after'), '0')
        sp.set(qn('w:before'), '0')
        sp.set(qn('w:line'), '240')
        pPr.append(sp)
        new_p.append(pPr)

        r = OxmlElement('w:r')
        rPr = OxmlElement('w:rPr')
        rFonts = OxmlElement('w:rFonts')
        rFonts.set(qn('w:ascii'), 'Consolas')
        rFonts.set(qn('w:hAnsi'), 'Consolas')
        rPr.append(rFonts)
        sz = OxmlElement('w:sz')
        sz.set(qn('w:val'), '18')
        rPr.append(sz)
        szCs = OxmlElement('w:szCs')
        szCs.set(qn('w:val'), '18')
        rPr.append(szCs)
        r.append(rPr)
        t = OxmlElement('w:t')
        t.set(qn('xml:space'), 'preserve')
        t.text = line
        r.append(t)
        new_p.append(r)
        prev._element.addnext(new_p)
        # find para
        for p in doc.paragraphs:
            if p._element is new_p:
                prev = p
                break

    # caption
    cap = insert_centered_text_after(prev, caption, 12)
    return cap


def make_table_after(after_para, headers, rows):
    """Create table after paragraph."""
    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.style = 'Table Grid'

    for j, h in enumerate(headers):
        cell = tbl.rows[0].cells[j]
        cell.text = h
        for r in cell.paragraphs[0].runs:
            r.bold = True
            r.font.size = Pt(10)

    for i, row in enumerate(rows):
        for j, val in enumerate(row):
            cell = tbl.rows[i + 1].cells[j]
            cell.text = str(val)
            for r in cell.paragraphs[0].runs:
                r.font.size = Pt(10)

    after_para._element.addnext(tbl._tbl)
    return tbl


# ============================================================
# STEP 1: CUT OBVIOUS ABBREVIATIONS
# ============================================================
log("1. Cutting obvious abbreviations...")
obvious = ['API ', 'CRUD ', 'CSV ', 'DTO ', 'HTTP ', 'JPA ', 'JSON ']
deleted = 0
for p in list(doc.paragraphs):
    txt = p.text.strip()
    if any(txt.startswith(a) for a in obvious) and ' - ' in txt.replace(' -- ', ' - ').replace(' \u2013 ', ' - ').replace(' \u2014 ', ' - '):
        delete_paragraph(p)
        deleted += 1
log(f"   Removed {deleted} abbreviations")


# ============================================================
# STEP 2: CUT OBVIOUS TERMS
# ============================================================
log("2. Cutting obvious terms...")
terms_cut = ['Асинхронное взаимодействие', 'Микросервисная архитектура']
deleted = 0
for p in list(doc.paragraphs):
    txt = p.text.strip()
    for t in terms_cut:
        if txt.startswith(t):
            delete_paragraph(p)
            deleted += 1
            break
log(f"   Removed {deleted} terms")


# ============================================================
# STEP 3: COMPACT SECTION 1.3.1 (Methodology)
# ============================================================
log("3. Compacting section 1.3.1...")
i1 = find_para_idx('1.3.1 Методологии жизненного цикла')
i2 = find_para_idx('1.3.2 Стандарты и нормативные')
if i1 >= 0 and i2 >= 0:
    body = [doc.paragraphs[i] for i in range(i1 + 1, i2)]
    text = (
        "Для разработки системы LAVANDA выбрана инкрементная модель жизненного цикла. "
        "Система создаётся последовательными приращениями, каждый из которых представляет "
        "законченный функциональный блок. Первый инкремент: инфраструктурный фундамент "
        "(аутентификация, управление сотрудниками, складской учёт). Второй: управление заказами "
        "и ценообразование. Третий: ML-компоненты (оптимизация скидок, прогнозирование спроса). "
        "Четвёртый: API Gateway, мониторинг и CI/CD. Подход обеспечивает локализацию рисков "
        "на уровне отдельного инкремента, раннее интеграционное тестирование и управляемое "
        "наращивание функциональности."
    )
    if body:
        clear_set(body[0], text)
        for p in body[1:]:
            delete_paragraph(p)
    log(f"   {len(body)} paragraphs -> 1")


# ============================================================
# STEP 4: COMPACT SECTION 1.3.2 (Standards)
# ============================================================
log("4. Compacting section 1.3.2...")
i1 = find_para_idx('1.3.2 Стандарты и нормативные')
i2 = find_para_idx('1.3.3 Методы структурного')
if i1 >= 0 and i2 >= 0:
    body = [doc.paragraphs[i] for i in range(i1 + 1, i2)]
    text = (
        "В проекте применяются следующие стандарты: "
        "ГОСТ 34 -- структурирование системы через выделение функциональных подсистем; "
        "ISO/IEC/IEEE 12207:2017 -- организация процессов жизненного цикла (контроль версий, "
        "автоматизированное тестирование, CI/CD); "
        "ГОСТ Р ИСО/МЭК 25010-2015 -- модель качества при оценке архитектурных решений "
        "(сопровождаемость, переносимость, защищённость); "
        "ISO 9001:2015 -- повторяемые процедуры верификации в конвейере сборки."
    )
    if body:
        clear_set(body[0], text)
        for p in body[1:]:
            delete_paragraph(p)
    log(f"   {len(body)} paragraphs -> 1")


# ============================================================
# STEP 5: COMPACT SECTION 1.3.3 (Modeling methods)
# ============================================================
log("5. Compacting section 1.3.3...")
i1 = find_para_idx('1.3.3 Методы структурного')
i2 = find_para_idx('1.3.4 Требования к документации')
if i1 >= 0 and i2 >= 0:
    body = [doc.paragraphs[i] for i in range(i1 + 1, i2)]
    text = (
        "Для моделирования системы используется комбинация UML и BPMN. "
        "UML: диаграммы классов (доменные модели каждого сервиса), "
        "диаграммы вариантов использования (роли администратора, менеджера, кассира), "
        "диаграммы последовательностей (межсервисное взаимодействие, например расчёт ML-скидки). "
        "BPMN: формализация бизнес-процессов предприятия (обработка заказа, управление свежестью, "
        "сборка букета). Инструментальная поддержка: PlantUML и draw.io."
    )
    if body:
        clear_set(body[0], text)
        for p in body[1:]:
            delete_paragraph(p)
    log(f"   {len(body)} paragraphs -> 1")


# ============================================================
# STEP 6: COMPACT SECTION 1.3.4 (Documentation requirements)
# ============================================================
log("6. Compacting section 1.3.4...")
i1 = find_para_idx('1.3.4 Требования к документации')
i2 = find_para_idx('1.4 Моделирование архитектуры')
if i1 >= 0 and i2 >= 0:
    body = [doc.paragraphs[i] for i in range(i1 + 1, i2)]
    text = (
        "API-документация генерируется автоматически через SpringDoc OpenAPI для Java-сервисов "
        "и Swagger UI для FastAPI ML-сервиса. ML-модели описаны с фиксацией входных признаков, "
        "метрик качества и метода формирования обучающей выборки. Управление миграциями БД -- "
        "Liquibase с версионированными changelog-файлами. Контроль версий -- Git с CI/CD."
    )
    if body:
        clear_set(body[0], text)
        for p in body[1:]:
            delete_paragraph(p)
    log(f"   {len(body)} paragraphs -> 1")


# ============================================================
# STEP 7: COMPACT INTRODUCTION
# ============================================================
log("7. Compacting introduction...")
i1 = -1
for i, p in enumerate(doc.paragraphs):
    if p.text.strip() == 'ВВЕДЕНИЕ':
        i1 = i
        break
i2 = find_para_idx('Глава 1.')
if i1 >= 0 and i2 >= 0:
    body = [doc.paragraphs[i] for i in range(i1 + 1, i2)]
    t1 = (
        "Автоматизация управления цветочным предприятием является актуальной задачей "
        "цифровизации малого бизнеса. Существующие решения на российском рынке либо ориентированы "
        "на смежные отрасли (ресторанный бизнес -- iiko), либо предоставляют лишь частичную "
        "автоматизацию (CRM -- Posiflora, базовый учёт -- Hoog). Ни одна из систем не обеспечивает "
        "полного цикла: от складского учёта со спецификой свежести цветов до финансовой аналитики "
        "и ML-прогнозирования спроса."
    )
    t2 = (
        "Цель работы -- разработка ERP-системы LAVANDA, комплексно автоматизирующей бизнес-процессы "
        "цветочного магазина: управление товарами и складом, обработку заказов, кассовые операции, "
        "кадровый и финансовый учёт. Система строится на микросервисной архитектуре (Java 21, "
        "Spring Boot 3.x, React, PostgreSQL) с интеграцией ML-моделей для оптимизации скидок "
        "и прогнозирования спроса."
    )
    if body:
        clear_set(body[0], t1)
        if len(body) > 1:
            clear_set(body[1], t2)
            for p in body[2:]:
                delete_paragraph(p)
        else:
            insert_text_after(body[0], t2)
    log(f"   {len(body)} paragraphs -> 2")


# ============================================================
# STEP 8: COMPARISON TABLE after section 1.1
# ============================================================
log("8. Adding comparison table...")
idx = find_para_idx('Такой анализ позволяет заложить прочную')
if idx < 0:
    idx = find_para_idx('1.2 Формализация требований')
    if idx >= 0:
        idx -= 1
if idx >= 0:
    ref = doc.paragraphs[idx]
    cap_text = 'Таблица -- Сравнение функциональности систем-аналогов и LAVANDA'
    cap = insert_centered_text_after(ref, cap_text, 12)
    if cap:
        headers = ['Система', 'POS', 'Склад', 'Свежесть', 'ML', 'Букеты', 'Кадры', 'Финансы', 'РФ']
        rows = [
            ['Posiflora',  '+', '+-', '--', '--', '+-', '--', '--', '+'],
            ['Hoog',       '--', '+-', '--', '--', '--', '--', '--', '+'],
            ['iiko',       '+', '+', '--', '--', '--', '+-', '+', '--'],
            ['МойСклад',   '+-', '+', '--', '--', '--', '+-', '+-', '+'],
            ['IRIS',       '+', '+', '--', '--', '+', '--', '--', '--'],
            ['Floranext',  '+', '+-', '--', '--', '+-', '--', '--', '--'],
            ['LAVANDA',    '+', '+', '+', '+', '+', '+', '+', '+'],
        ]
        make_table_after(cap, headers, rows)
    log("   Comparison table added")


# ============================================================
# STEP 9: COMPONENT DIAGRAM in section 2.1
# ============================================================
log("9. Adding component diagram to 2.1...")
idx = find_para_idx('Асинхронное -- через Apache Kafka')
if idx < 0:
    idx = find_para_idx('2.2 Технологический стек')
    if idx >= 0:
        idx -= 1
img = os.path.join(DIAGRAMS, 'c04_component_diagram.png')
if idx >= 0:
    ref = doc.paragraphs[idx]
    desc = insert_text_after(ref,
        "На рисунке 16 представлена диаграмма компонентов системы, отражающая "
        "взаимодействие микросервисов через API Gateway и Apache Kafka. Клиентское приложение "
        "обращается к единой точке входа (Gateway), которая маршрутизирует запросы к целевым "
        "сервисам. Асинхронное взаимодействие между сервисами осуществляется через топики Kafka."
    )
    if desc and os.path.exists(img):
        img_p = insert_image_after(desc, img, Inches(5.5))
        if img_p:
            insert_centered_text_after(img_p, 'Рисунок 16 -- Диаграмма компонентов системы LAVANDA')
    log("   Component diagram inserted with description")


# ============================================================
# STEP 10: ER DIAGRAM + LISTINGS in section 2.3
# ============================================================
log("10. Adding ER diagram and listings to 2.3...")
idx = find_para_idx('Миграции базы данных управляются через Liquibase')
er_img = os.path.join(DIAGRAMS, 'c07_er_diagram.png')
if idx >= 0:
    ref = doc.paragraphs[idx]

    # ER diagram with context
    er_desc = insert_text_after(ref,
        "На рисунке 17 представлена ER-диаграмма, отражающая структуру баз данных "
        "микросервисов. Каждый сервис владеет собственной схемой (паттерн Database-per-Service), "
        "что обеспечивает изоляцию данных и независимое масштабирование. Основные сущности: "
        "Product, FreshnessCalendar, Order, OrderItem, Employee, Bouquet, BouquetComponent."
    )
    if er_desc and os.path.exists(er_img):
        img_p = insert_image_after(er_desc, er_img, Inches(5.5))
        if img_p:
            er_cap = insert_centered_text_after(img_p, 'Рисунок 17 -- ER-диаграмма баз данных микросервисов')
        else:
            er_cap = er_desc
    else:
        er_cap = er_desc if er_desc else ref

    # Listing 1: Controller with context
    l1_intro = insert_text_after(er_cap,
        "В листинге 1 представлен фрагмент REST-контроллера order-service, "
        "демонстрирующий многослойную архитектуру: контроллер принимает HTTP-запрос, "
        "делегирует бизнес-логику сервисному слою через OrderService и преобразует "
        "доменную модель в DTO через OrderMapper."
    )
    listing1 = '''@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final OrderMapper orderMapper;

    @PostMapping
    public ResponseEntity<OrderDto> createOrder(
            @Valid @RequestBody CreateOrderRequest request) {
        Order order = orderMapper.toEntity(request);
        Order created = orderService.createOrder(order);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderMapper.toDto(created));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderDto> getOrderById(@PathVariable Long id) {
        return orderService.getOrderById(id)
                .map(orderMapper::toDto)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}'''
    if l1_intro:
        l1_cap = insert_code_block_after(l1_intro, listing1,
            'Листинг 1 -- REST-контроллер управления заказами (OrderController.java)')
    else:
        l1_cap = er_cap

    # Listing 2: Kafka with context
    l2_intro = insert_text_after(l1_cap,
        "В листинге 2 показана реализация событийно-ориентированного взаимодействия "
        "через Apache Kafka. OrderEventPublisher отправляет события о создании и изменении "
        "статуса заказов в соответствующие топики. OrderEventListener принимает события "
        "от других сервисов (например, о сборке букета из bouquet-service)."
    )
    listing2 = '''// OrderEventPublisher.java
@Component
@RequiredArgsConstructor
public class OrderEventPublisher {
    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishOrderCreated(OrderEvent event) {
        kafkaTemplate.send(KafkaConfig.TOPIC_ORDER_CREATED,
                String.valueOf(event.getOrderId()), event);
    }

    public void publishOrderStatusChanged(OrderEvent event) {
        kafkaTemplate.send(KafkaConfig.TOPIC_ORDER_STATUS_CHANGED,
                String.valueOf(event.getOrderId()), event);
    }
}

// OrderEventListener.java
@Component
public class OrderEventListener {
    @KafkaListener(topics = KafkaConfig.TOPIC_BOUQUET_ASSEMBLED,
                   groupId = KafkaConfig.GROUP_ORDER)
    public void onBouquetAssembled(Map<String, Object> event) {
        log.info("Bouquet assembled: orderId={}", event.get("orderId"));
    }
}'''
    if l2_intro:
        l2_cap = insert_code_block_after(l2_intro, listing2,
            'Листинг 2 -- Kafka: публикация и потребление событий между микросервисами')
    else:
        l2_cap = l1_cap

    # Listing 3: FastAPI with context
    l3_intro = insert_text_after(l2_cap,
        "В листинге 3 представлен endpoint прогнозирования спроса ML-сервиса на FastAPI. "
        "Сервис загружает историю продаж из order-service через HTTP, строит прогноз "
        "методом Holt-Winters и возвращает результат с метриками качества (MAE, RMSE)."
    )
    listing3 = '''@app.post("/api/forecast/orders", response_model=ForecastResponse)
async def forecast_orders(request: ForecastRequest | None = None):
    horizon = request.horizon_days if request else FORECAST_HORIZON_DAYS
    end_date = date.today()
    start_date = end_date - timedelta(days=540)

    daily_sales = await fetch_daily_sales(start_date, end_date)
    if not daily_sales:
        raise HTTPException(status_code=404, detail="No data")

    dates = [s.date for s in daily_sales]
    values = [float(s.orderCount) for s in daily_sales]
    forecast_points, mae, rmse, model_name = run_forecast(
        dates, values, horizon, "order_count"
    )
    return ForecastResponse(
        metric="order_count", model_used=model_name,
        mae=mae, rmse=rmse,
        historical=daily_sales, forecast=forecast_points,
    )'''
    if l3_intro:
        insert_code_block_after(l3_intro, listing3,
            'Листинг 3 -- FastAPI endpoint прогнозирования спроса (forecast-service)')

    log("   ER diagram + 3 listings inserted with context")


# ============================================================
# STEP 11: STATE DIAGRAM for orders
# ============================================================
log("11. Adding order state diagram...")
idx = find_para_idx('Рисунок 11')
state_img = os.path.join(DIAGRAMS, 'c08_state_order.png')
if idx >= 0 and os.path.exists(state_img):
    ref = doc.paragraphs[idx]
    desc = insert_text_after(ref,
        "На рисунке 18 представлена диаграмма состояний заказа, отражающая жизненный цикл "
        "заказа в системе: от создания (NEW) через подтверждение (CONFIRMED), сборку (ASSEMBLING), "
        "готовность (READY) до завершения (COMPLETED) или отмены (CANCELLED). Переходы между "
        "состояниями инициируются действиями пользователей и событиями из смежных сервисов."
    )
    if desc:
        img_p = insert_image_after(desc, state_img, Inches(5.0))
        if img_p:
            insert_centered_text_after(img_p, 'Рисунок 18 -- Диаграмма состояний заказа')
    log("   Order state diagram inserted with description")


# ============================================================
# STEP 12: DEPLOYMENT DIAGRAM in section 2.7
# ============================================================
log("12. Adding deployment diagram to 2.7...")
idx = find_para_idx('Система поддерживает Health Check')
deploy_img = os.path.join(DIAGRAMS, 'c09_deployment_diagram.png')
if idx >= 0 and os.path.exists(deploy_img):
    ref = doc.paragraphs[idx]
    desc = insert_text_after(ref,
        "На рисунке 19 представлена диаграмма развёртывания системы. Все компоненты "
        "оркестрируются через Docker Compose: 7 Java-контейнеров, Python ML-сервис, "
        "PostgreSQL 15 (отдельный экземпляр для каждого сервиса), Redis 7 (кэш и rate limiting), "
        "Apache Kafka 3.8.0 (KRaft), MinIO (объектное хранилище) и pgAdmin."
    )
    if desc:
        img_p = insert_image_after(desc, deploy_img, Inches(5.5))
        if img_p:
            insert_centered_text_after(img_p, 'Рисунок 19 -- Диаграмма развёртывания')
    log("   Deployment diagram inserted with description")


# ============================================================
# STEP 13: EXPAND ML SECTION (2.6)
# ============================================================
log("13. Expanding ML section...")

# --- 2.6.1 LightGBM: expand after the existing text about hyperparameters ---
idx_hyper = find_para_idx('Алгоритм: LightGBM')
if idx_hyper >= 0:
    ref = doc.paragraphs[idx_hyper]

    # Replace the terse hyperparameter paragraph with expanded version
    clear_set(ref, (
        "Алгоритм: LightGBM -- градиентный бустинг над деревьями решений. Гиперпараметры: "
        "300 деревьев, максимальная глубина 6, learning_rate=0.05, num_leaves=31, "
        "min_child_samples=20. Регуляризация: L1 (reg_alpha=0.1) и L2 (reg_lambda=0.1) "
        "совместно со стохастической подвыборкой строк (subsample=0.8) и признаков "
        "(colsample_bytree=0.8) на каждом дереве. Обучаются три модели одновременно: "
        "основная (функция потерь MSE) для точечного прогноза, и две квантильные "
        "(alpha=0.1 и alpha=0.9) для построения 80%-го доверительного интервала."
    ))

# Expand after training data paragraph
idx_train = find_para_idx('Обучающие данные: синтетические')
if idx_train >= 0:
    ref = doc.paragraphs[idx_train]

    # Replace with expanded version
    clear_set(ref, (
        "Обучающие данные формируются по трёхуровневой стратегии. При холодном старте "
        "(отсутствие реальных данных) генерируется синтетический датасет из 15 000 записей "
        "с детерминированным seed=42. При накоплении менее 50 реальных записей из таблицы "
        "freshness_calendar используется смешанный режим: реальные данные дополняются синтетикой. "
        "При достижении порога MIN_REAL_SAMPLES=50 модель обучается исключительно на реальных данных."
    ))

    # Add synthetic data details
    synth_desc = insert_text_after(ref, (
        "Целевая переменная синтетических данных (optimal_discount) формируется как композиция "
        "10 компонентов: сигмоидальная базовая скидка от свежести (центр при 35%), "
        "категорийный модификатор (от -5 до +4 п.п. в зависимости от вида цветка), "
        "штраф за температуру хранения (нелинейный, с оптимумом 2-6 C), штраф за влажность "
        "(оптимум 80-90%), праздничный эффект (-12 п.п., высокий спрос снижает необходимость скидки), "
        "эффект остатка на складе (логарифмический, свыше 30 единиц), эффект дня недели "
        "(пятница/суббота -4 п.п., понедельник/вторник +2 п.п.), сезонность (синусоида с периодом 12 месяцев), "
        "срочность (экспоненциальный рост скидки при приближении к сроку годности) "
        "и взаимодействие свежесть x запас. Добавляется гауссовский шум N(0, 4) для предотвращения "
        "переобучения на точную функциональную форму. Итоговое значение ограничивается диапазоном [0, 60]%."
    ))

    # Add unsold batch correction
    if synth_desc:
        unsold_desc = insert_text_after(synth_desc, (
            "При загрузке реальных данных из inventory-service применяется коррекция для "
            "нереализованных партий: если партия не была продана при скидке X, "
            "целевая скидка увеличивается на 15 процентных пунктов (с ограничением до 60%). "
            "Это создаёт неявный сигнал обратной связи: неудачные ценовые решения "
            "корректируют модель в сторону более агрессивного ценообразования для аналогичных условий. "
            "Разбиение данных: 80% обучение, 20% тест (random_state=42). "
            "Метрики качества на тестовой выборке: MAE = 2-3%, RMSE = 3-4%."
        ))

# --- 2.6.2 Holt-Winters: expand ---
idx_hw = find_para_idx('Метод тройного экспоненциального сглаживания')
if idx_hw >= 0:
    ref = doc.paragraphs[idx_hw]
    clear_set(ref, (
        "Прогнозирование спроса реализовано методом тройного экспоненциального сглаживания "
        "Holt-Winters (statsmodels ExponentialSmoothing). Модель декомпозирует временной ряд "
        "на три компоненты: уровень (базовое значение), тренд (аддитивный) и сезонность "
        "(аддитивная, период 7 дней). Параметры сглаживания оптимизируются методом максимального "
        "правдоподобия (optimized=True). Данные загружаются из order-service через HTTP: "
        "агрегированные дневные продажи за последние 18 месяцев."
    ))

    hw_detail = insert_text_after(ref, (
        "Оценка качества: тестовая выборка составляет min(14, 20% данных) последних дней. "
        "Модель обучается дважды: на обучающей части для расчёта метрик (MAE, RMSE), "
        "затем на полном наборе для итогового прогноза. Доверительный интервал строится "
        "на основе стандартного отклонения остатков с z-коэффициентом 1.645 (90%) и "
        "линейно нарастающей неопределённостью (+2% на каждый день горизонта прогноза)."
    ))

# Expand holiday paragraph
idx_holiday = find_para_idx('Праздничная корректировка: прогноз умножается')
if idx_holiday >= 0:
    ref = doc.paragraphs[idx_holiday]
    clear_set(ref, (
        "Праздничная корректировка реализована как мультипликативная поправка к прогнозу "
        "Holt-Winters. Для каждой даты горизонта проверяется попадание в праздничный период, "
        "прогнозное значение умножается на соответствующий коэффициент. "
        "Мультипликаторы определены эмпирически на основе статистики цветочного рынка РФ. "
        "Пиковый спрос приходится на 8 марта (коэффициент 8.0), также учитываются: "
        "14 февраля (5.0), канун 8 марта (7 марта -- 4.0, 6 марта -- 3.0), "
        "1 сентября (3.5), День учителя (3.0), Новый год (2.5). "
        "Fallback-стратегия: при недостатке данных (менее 14 точек) или ошибке обучения "
        "применяется скользящее среднее за последние 7 наблюдений."
    ))

# --- 2.6.3 Integration: expand ---
idx_integ = find_para_idx('Взаимодействие: inventory-service отправляет')
if idx_integ >= 0:
    ref = doc.paragraphs[idx_integ]
    clear_set(ref, (
        "Взаимодействие: inventory-service отправляет HTTP POST /api/pricing/predict в forecast-service "
        "с характеристиками товара (свежесть, температура, влажность, остаток, категория). "
        "Ответ содержит: оптимальную скидку (optimal_discount), доверительный интервал "
        "(confidence_low, confidence_high), rule-based скидку для сравнения, перечень "
        "использованных признаков и источник данных обучения (synthetic/real/mixed). "
        "Таймауты: connect=5 с, request=10 с. При недоступности ML-сервиса или ошибке ответа "
        "inventory-service автоматически применяет rule-based правила (fallback): "
        "свежесть <=10% -- скидка 50%, <=30% -- 30%, <=50% -- 20%, <=70% -- 10%, иначе 0%."
    ))

# Expand model persistence
idx_persist = find_para_idx('Обученные модели сериализуются')
if idx_persist >= 0:
    ref = doc.paragraphs[idx_persist]
    clear_set(ref, (
        "Обученные модели сериализуются через pickle в директорию ml_models/: "
        "discount_model.pkl (основная), discount_model_q10.pkl и discount_model_q90.pkl "
        "(квантильные), category_encoder.pkl (LabelEncoder для категорий цветов). "
        "При старте сервиса (lifespan event FastAPI) проверяется наличие файлов моделей: "
        "если все существуют -- загрузка мгновенная, иначе запускается полный цикл обучения. "
        "Доступен endpoint POST /api/pricing/retrain для принудительного переобучения "
        "с возможностью указания режима (force_synthetic, min_real_samples). "
        "Также реализован пакетный endpoint POST /api/pricing/predict-batch "
        "для одновременного расчёта скидок по нескольким товарам."
    ))

log("   ML section expanded")


# ============================================================
# STEP 14: UPDATE REFERAT COUNTERS
# ============================================================
log("14. Updating referat counters...")
for p in doc.paragraphs:
    if p.text.strip().startswith('Отчет 44 с.'):
        clear_set(p, 'Отчет 44 с., 1 ч., 19 рис., 9 табл., 3 листинга')
        log("   Referat updated")
        break


# ============================================================
# SAVE
# ============================================================
log(f"Saving {DST}...")
doc.save(DST)
log("Done!")
log("Manual steps in Word:")
log("  1. Update Table of Contents (right-click -> Update Field)")
log("  2. Check figure numbering")
log("  3. Check listing formatting (Consolas 9pt)")
log("  4. Check inserted diagram sizes")
