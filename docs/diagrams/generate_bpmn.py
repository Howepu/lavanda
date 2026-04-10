"""
generate_bpmn.py — генератор BPMN 2.0 XML для проекта LAVANDA
Создаёт 4 .bpmn файла, совместимых с bpmn.io и Camunda Modeler
"""
import textwrap

HEADER = '''<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"
             xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
             xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
             xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
             id="Definitions_1"
             targetNamespace="http://lavanda.omstu.ru">'''
FOOTER = '</definitions>'


def b(x, y, w, h):
    return f'<dc:Bounds x="{x}" y="{y}" width="{w}" height="{h}"/>'


def shape(eid, x, y, w, h, marker=False, expanded=None, horizontal=None):
    attrs = f'id="S_{eid}" bpmnElement="{eid}"'
    if marker:
        attrs += ' isMarkerVisible="true"'
    if expanded is not None:
        attrs += f' isExpanded="{"true" if expanded else "false"}"'
    if horizontal is not None:
        attrs += f' isHorizontal="{"true" if horizontal else "false"}"'
    return f'      <bpmndi:BPMNShape {attrs}>\n        {b(x,y,w,h)}\n      </bpmndi:BPMNShape>'


def edge(eid, *points, label=None):
    wps = '\n        '.join(f'<di:waypoint x="{px}" y="{py}"/>' for px, py in points)
    lbl = ''
    if label:
        lbl = f'\n        <bpmndi:BPMNLabel><dc:Bounds x="{points[0][0]}" y="{points[0][1]-20}" width="50" height="20"/></bpmndi:BPMNLabel>'
    return f'      <bpmndi:BPMNEdge id="E_{eid}" bpmnElement="{eid}">\n        {wps}{lbl}\n      </bpmndi:BPMNEdge>'


def save(path, content):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f'Saved: {path}')


# ══════════════════════════════════════════════════════════════════
# BPMN 1 — Пополнение склада
# 2 lanes: Менеджер | Inventory Service
# ══════════════════════════════════════════════════════════════════
def bpmn_stock():
    # pool top-left: (150,80), lane height=150
    PX, PY, PW, PH = 150, 80, 1380, 300
    ly1 = PY + 75   # Manager  center-y
    ly2 = PY + 225  # System   center-y

    xml = f'''{HEADER}

  <collaboration id="Collab_1">
    <participant id="Part_1" name="Пополнение склада" processRef="Proc_Stock"/>
  </collaboration>

  <process id="Proc_Stock" isExecutable="false">
    <laneSet id="LS_1">
      <lane id="Ln_M" name="Менеджер">
        <flowNodeRef>SE1</flowNodeRef>
        <flowNodeRef>T1</flowNodeRef>
        <flowNodeRef>T2</flowNodeRef>
        <flowNodeRef>GW1</flowNodeRef>
        <flowNodeRef>T_ret</flowNodeRef>
        <flowNodeRef>T4</flowNodeRef>
        <flowNodeRef>EE1</flowNodeRef>
      </lane>
      <lane id="Ln_S" name="Inventory Service">
        <flowNodeRef>GW2</flowNodeRef>
        <flowNodeRef>T5</flowNodeRef>
        <flowNodeRef>T6</flowNodeRef>
        <flowNodeRef>GW3</flowNodeRef>
        <flowNodeRef>T7</flowNodeRef>
      </lane>
    </laneSet>

    <startEvent id="SE1" name="Начало"/>
    <task id="T1" name="Получить накладную&#10;от поставщика"/>
    <task id="T2" name="Сверить товар&#10;с накладной"/>
    <exclusiveGateway id="GW1" name="Расхождения?" default="F_no"/>
    <task id="T_ret" name="Вернуть поставщику&#10;(акт расхождения)"/>
    <task id="T4" name="Внести данные&#10;о поставке"/>
    <exclusiveGateway id="GW2" name="Товар в каталоге?" default="F_da"/>
    <task id="T5" name="Создать карточку&#10;товара"/>
    <task id="T6" name="Обновить остаток&#10;на складе"/>
    <exclusiveGateway id="GW3" name=""/>
    <task id="T7" name="Записать партию&#10;в календарь свежести"/>
    <endEvent id="EE1" name="Приёмка завершена"/>

    <sequenceFlow id="F1"    sourceRef="SE1"   targetRef="T1"/>
    <sequenceFlow id="F2"    sourceRef="T1"    targetRef="T2"/>
    <sequenceFlow id="F3"    sourceRef="T2"    targetRef="GW1"/>
    <sequenceFlow id="F_da"  sourceRef="GW1"   targetRef="T_ret" name="Да"/>
    <sequenceFlow id="F_ret" sourceRef="T_ret" targetRef="T2"/>
    <sequenceFlow id="F_no"  sourceRef="GW1"   targetRef="T4"    name="Нет"/>
    <sequenceFlow id="F4"    sourceRef="T4"    targetRef="GW2"/>
    <sequenceFlow id="F5"    sourceRef="GW2"   targetRef="T5"    name="Нет"/>
    <sequenceFlow id="F6"    sourceRef="GW2"   targetRef="T6"    name="Да"/>
    <sequenceFlow id="F7"    sourceRef="T5"    targetRef="GW3"/>
    <sequenceFlow id="F8"    sourceRef="T6"    targetRef="GW3"/>
    <sequenceFlow id="F9"    sourceRef="GW3"   targetRef="T7"/>
    <sequenceFlow id="F10"   sourceRef="T7"    targetRef="EE1"/>
  </process>

  <bpmndi:BPMNDiagram id="Diagram_1">
    <bpmndi:BPMNPlane id="Plane_1" bpmnElement="Collab_1">
      {shape("Part_1",  PX,    PY,    PW,   PH,   expanded=True, horizontal=True)}
      {shape("Ln_M",   PX+30, PY,    PW-30, 150,  horizontal=True)}
      {shape("Ln_S",   PX+30, PY+150,PW-30, 150,  horizontal=True)}

      {shape("SE1",    PX+60-18,  ly1-18,   36,  36)}
      {shape("T1",     PX+190-60, ly1-30,  120,  60)}
      {shape("T2",     PX+370-60, ly1-30,  120,  60)}
      {shape("GW1",    PX+530-25, ly1-25,   50,  50, marker=True)}
      {shape("T_ret",  PX+530-60, PY+35,   120,  60)}
      {shape("T4",     PX+680-60, ly1-30,  120,  60)}

      {shape("GW2",    PX+850-25, ly2-25,   50,  50, marker=True)}
      {shape("T5",     PX+1010-60,PY+165,  120,  60)}
      {shape("T6",     PX+1010-60,PY+225,  120,  60)}
      {shape("GW3",    PX+1160-25,ly2-25,   50,  50)}
      {shape("T7",     PX+1290-60,ly2-30,  120,  60)}
      {shape("EE1",    PX+1430-18,ly1-18,   36,  36)}

      {edge("F1",    (PX+60,ly1),           (PX+130,ly1))}
      {edge("F2",    (PX+250,ly1),          (PX+310,ly1))}
      {edge("F3",    (PX+430,ly1),          (PX+505,ly1))}
      {edge("F_da",  (PX+530,PY+50),        (PX+530,PY+35), label="Да")}
      {edge("F_ret", (PX+530,PY+35),        (PX+370,PY+35), (PX+370,ly1))}
      {edge("F_no",  (PX+555,ly1),          (PX+620,ly1), label="Нет")}
      {edge("F4",    (PX+740,ly1),          (PX+850,ly1), (PX+850,PY+150))}
      {edge("F5",    (PX+850,PY+175),       (PX+850,PY+195), (PX+950,PY+195), label="Нет")}
      {edge("F6",    (PX+875,ly2),          (PX+950,ly2), label="Да")}
      {edge("F7",    (PX+1070,PY+195),      (PX+1160,PY+195), (PX+1160,ly2))}
      {edge("F8",    (PX+1070,ly2),         (PX+1135,ly2))}
      {edge("F9",    (PX+1185,ly2),         (PX+1230,ly2))}
      {edge("F10",   (PX+1350,ly2),         (PX+1430,ly2), (PX+1430,ly1))}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>

{FOOTER}'''
    save('d:/lavanda/docs/diagrams/bpmn_01_stock_replenishment.bpmn', xml)


# ══════════════════════════════════════════════════════════════════
# BPMN 2 — Оформление заказа
# 2 lanes: Менеджер | Order Service
# ══════════════════════════════════════════════════════════════════
def bpmn_order():
    PX, PY, PW, PH = 150, 80, 1400, 300
    ly1 = PY + 75   # Manager  center-y
    ly2 = PY + 225  # Order Service center-y

    xml = f'''{HEADER}

  <collaboration id="Collab_2">
    <participant id="Part_2" name="Оформление заказа" processRef="Proc_Order"/>
  </collaboration>

  <process id="Proc_Order" isExecutable="false">
    <laneSet id="LS_2">
      <lane id="Ln_M" name="Менеджер">
        <flowNodeRef>SE1</flowNodeRef>
        <flowNodeRef>T1</flowNodeRef>
        <flowNodeRef>T_err</flowNodeRef>
        <flowNodeRef>EE1</flowNodeRef>
      </lane>
      <lane id="Ln_O" name="Order Service">
        <flowNodeRef>T2</flowNodeRef>
        <flowNodeRef>GW1</flowNodeRef>
        <flowNodeRef>GW2</flowNodeRef>
        <flowNodeRef>T3</flowNodeRef>
        <flowNodeRef>T4</flowNodeRef>
        <flowNodeRef>T5</flowNodeRef>
      </lane>
    </laneSet>

    <startEvent id="SE1" name="Начало"/>
    <task id="T1" name="Сформировать корзину&#10;и нажать «Оформить»"/>
    <task id="T2" name="Проверить наличие&#10;товаров на складе"/>
    <exclusiveGateway id="GW1" name="Товары&#10;доступны?" default="F_yes"/>
    <task id="T_err" name="Сообщить менеджеру&#10;об отсутствии товара"/>
    <exclusiveGateway id="GW2" name="Промокод&#10;указан?" default="F_npc"/>
    <task id="T3" name="Применить скидку&#10;к заказу"/>
    <task id="T4" name="Сохранить заказ&#10;в базе данных"/>
    <task id="T5" name="Kafka: order.created&#10;резервировать товары"/>
    <endEvent id="EE1" name="Заказ оформлен"/>

    <sequenceFlow id="F1"    sourceRef="SE1"   targetRef="T1"/>
    <sequenceFlow id="F2"    sourceRef="T1"    targetRef="T2"/>
    <sequenceFlow id="F_no"  sourceRef="GW1"   targetRef="T_err"  name="Нет"/>
    <sequenceFlow id="F_ret" sourceRef="T_err" targetRef="T1"/>
    <sequenceFlow id="F_yes" sourceRef="GW1"   targetRef="GW2"    name="Да"/>
    <sequenceFlow id="F_pc"  sourceRef="GW2"   targetRef="T3"     name="Да"/>
    <sequenceFlow id="F_npc" sourceRef="GW2"   targetRef="T4"     name="Нет"/>
    <sequenceFlow id="F3"    sourceRef="T3"    targetRef="T4"/>
    <sequenceFlow id="F4"    sourceRef="T4"    targetRef="T5"/>
    <sequenceFlow id="F5"    sourceRef="T5"    targetRef="EE1"/>
    <sequenceFlow id="F_chk" sourceRef="T2"    targetRef="GW1"/>
  </process>

  <bpmndi:BPMNDiagram id="Diagram_2">
    <bpmndi:BPMNPlane id="Plane_2" bpmnElement="Collab_2">
      {shape("Part_2",   PX,    PY,    PW,   PH,   expanded=True, horizontal=True)}
      {shape("Ln_M",    PX+30, PY,    PW-30, 150,  horizontal=True)}
      {shape("Ln_O",    PX+30, PY+150,PW-30, 150,  horizontal=True)}

      {shape("SE1",     PX+60-18,  ly1-18,  36,  36)}
      {shape("T1",      PX+200-60, ly1-30, 120,  60)}
      {shape("T_err",   PX+530-60, PY+35,  120,  60)}
      {shape("EE1",     PX+1350-18,ly1-18,  36,  36)}

      {shape("T2",      PX+380-60, ly2-30, 120,  60)}
      {shape("GW1",     PX+530-25, ly2-25,  50,  50, marker=True)}
      {shape("GW2",     PX+680-25, ly2-25,  50,  50, marker=True)}
      {shape("T3",      PX+830-60, PY+180, 120,  60)}
      {shape("T4",      PX+1000-60,ly2-30, 120,  60)}
      {shape("T5",      PX+1180-60,ly2-30, 120,  60)}

      {edge("F1",    (PX+60,ly1),      (PX+140,ly1))}
      {edge("F2",    (PX+260,ly1),     (PX+380,ly1),  (PX+380,ly2-30))}
      {edge("F_chk", (PX+440,ly2),     (PX+505,ly2))}
      {edge("F_no",  (PX+530,PY+150),  (PX+530,PY+35+60), label="Нет")}
      {edge("F_ret", (PX+530,PY+35),   (PX+200,PY+35),  (PX+200,ly1-30))}
      {edge("F_yes", (PX+555,ly2),     (PX+655,ly2), label="Да")}
      {edge("F_pc",  (PX+680,ly2+25),  (PX+680,PY+210), (PX+770,PY+210), label="Да")}
      {edge("F_npc", (PX+705,ly2),     (PX+940,ly2), label="Нет")}
      {edge("F3",    (PX+890,PY+210),  (PX+1000,PY+210), (PX+1000,ly2+30))}
      {edge("F4",    (PX+1060,ly2),    (PX+1120,ly2))}
      {edge("F5",    (PX+1240,ly2),    (PX+1350,ly2),  (PX+1350,ly1))}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>

{FOOTER}'''
    save('d:/lavanda/docs/diagrams/bpmn_02_order_process.bpmn', xml)


# ══════════════════════════════════════════════════════════════════
# BPMN 3 — Сборка букета
# 3 lanes: Менеджер | Bouquet Service | Флорист
# ══════════════════════════════════════════════════════════════════
def bpmn_bouquet():
    PX, PY, PW, PH = 150, 80, 1380, 450
    ly1 = PY + 75    # Менеджер
    ly2 = PY + 225   # Bouquet Service
    ly3 = PY + 375   # Флорист

    xml = f'''{HEADER}

  <collaboration id="Collab_3">
    <participant id="Part_3" name="Сборка букета" processRef="Proc_Bouquet"/>
  </collaboration>

  <process id="Proc_Bouquet" isExecutable="false">
    <laneSet id="LS_3">
      <lane id="Ln_M" name="Менеджер">
        <flowNodeRef>SE1</flowNodeRef>
        <flowNodeRef>GW_tmpl</flowNodeRef>
        <flowNodeRef>T_tmpl</flowNodeRef>
        <flowNodeRef>T_manual</flowNodeRef>
        <flowNodeRef>GW_tmpl_m</flowNodeRef>
        <flowNodeRef>T_fix</flowNodeRef>
        <flowNodeRef>EE1</flowNodeRef>
      </lane>
      <lane id="Ln_B" name="Bouquet Service">
        <flowNodeRef>T_check</flowNodeRef>
        <flowNodeRef>GW_avail</flowNodeRef>
        <flowNodeRef>T_reserve</flowNodeRef>
        <flowNodeRef>T_create</flowNodeRef>
        <flowNodeRef>T_ready</flowNodeRef>
      </lane>
      <lane id="Ln_F" name="Флорист">
        <flowNodeRef>T_assemble</flowNodeRef>
        <flowNodeRef>GW_qual</flowNodeRef>
        <flowNodeRef>T_redo</flowNodeRef>
        <flowNodeRef>GW_qual_m</flowNodeRef>
        <flowNodeRef>T_done</flowNodeRef>
      </lane>
    </laneSet>

    <startEvent id="SE1" name="Начало"/>
    <exclusiveGateway id="GW_tmpl"  name="По шаблону?"/>
    <task id="T_tmpl"   name="Выбрать шаблон"/>
    <task id="T_manual" name="Указать состав&#10;вручную"/>
    <exclusiveGateway id="GW_tmpl_m" name=""/>
    <task id="T_check"  name="Проверить наличие&#10;компонентов"/>
    <exclusiveGateway id="GW_avail" name="Компоненты&#10;доступны?" default="F_avail"/>
    <task id="T_fix"    name="Скорректировать&#10;состав заказа"/>
    <task id="T_reserve" name="Зарезервировать&#10;компоненты"/>
    <task id="T_create"  name="Создать букет&#10;[IN_PROGRESS]"/>
    <task id="T_assemble" name="Собрать и&#10;упаковать букет"/>
    <exclusiveGateway id="GW_qual" name="Качество OK?"/>
    <task id="T_redo"   name="Переделать&#10;букет"/>
    <exclusiveGateway id="GW_qual_m" name=""/>
    <task id="T_done"   name="Отметить готовность"/>
    <task id="T_ready"  name="Статус → READY&#10;Kafka: bouquet.ready"/>
    <endEvent id="EE1"  name="Букет передан"/>

    <sequenceFlow id="F1"     sourceRef="SE1"      targetRef="GW_tmpl"/>
    <sequenceFlow id="F_yes"  sourceRef="GW_tmpl"  targetRef="T_tmpl"    name="Да"/>
    <sequenceFlow id="F_man"  sourceRef="GW_tmpl"  targetRef="T_manual"  name="Нет"/>
    <sequenceFlow id="F_tm"   sourceRef="T_tmpl"   targetRef="GW_tmpl_m"/>
    <sequenceFlow id="F_mm"   sourceRef="T_manual" targetRef="GW_tmpl_m"/>
    <sequenceFlow id="F2"     sourceRef="GW_tmpl_m" targetRef="T_check"/>
    <sequenceFlow id="F3"     sourceRef="T_check"  targetRef="GW_avail"/>
    <sequenceFlow id="F_no"   sourceRef="GW_avail" targetRef="T_fix"     name="Нет"/>
    <sequenceFlow id="F_fix"  sourceRef="T_fix"    targetRef="T_check"/>
    <sequenceFlow id="F_avail" sourceRef="GW_avail" targetRef="T_reserve" name="Да"/>
    <sequenceFlow id="F4"     sourceRef="T_reserve" targetRef="T_create"/>
    <sequenceFlow id="F5"     sourceRef="T_create" targetRef="T_assemble"/>
    <sequenceFlow id="F6"     sourceRef="T_assemble" targetRef="GW_qual"/>
    <sequenceFlow id="F_bad"  sourceRef="GW_qual"  targetRef="T_redo"    name="Нет"/>
    <sequenceFlow id="F_redo" sourceRef="T_redo"   targetRef="GW_qual_m"/>
    <sequenceFlow id="F_ok"   sourceRef="GW_qual"  targetRef="GW_qual_m" name="Да"/>
    <sequenceFlow id="F7"     sourceRef="GW_qual_m" targetRef="T_done"/>
    <sequenceFlow id="F8"     sourceRef="T_done"   targetRef="T_ready"/>
    <sequenceFlow id="F9"     sourceRef="T_ready"  targetRef="EE1"/>
  </process>

  <bpmndi:BPMNDiagram id="Diagram_3">
    <bpmndi:BPMNPlane id="Plane_3" bpmnElement="Collab_3">
      {shape("Part_3",    PX,    PY,    PW,   PH,   expanded=True, horizontal=True)}
      {shape("Ln_M",     PX+30, PY,    PW-30, 150,  horizontal=True)}
      {shape("Ln_B",     PX+30, PY+150,PW-30, 150,  horizontal=True)}
      {shape("Ln_F",     PX+30, PY+300,PW-30, 150,  horizontal=True)}

      {shape("SE1",      PX+60-18,    ly1-18,  36, 36)}
      {shape("GW_tmpl",  PX+180-25,   ly1-25,  50, 50, marker=True)}
      {shape("T_tmpl",   PX+320-60,   PY+30,  120, 60)}
      {shape("T_manual", PX+320-60,   ly1-30, 120, 60)}
      {shape("GW_tmpl_m",PX+470-25,   ly1-25,  50, 50)}
      {shape("T_fix",    PX+620-60,   PY+35,  120, 60)}
      {shape("EE1",      PX+1340-18,  ly1-18,  36, 36)}

      {shape("T_check",  PX+620-60,   ly2-30, 120, 60)}
      {shape("GW_avail", PX+780-25,   ly2-25,  50, 50, marker=True)}
      {shape("T_reserve",PX+940-60,   ly2-30, 120, 60)}
      {shape("T_create", PX+1090-60,  ly2-30, 120, 60)}
      {shape("T_ready",  PX+1240-60,  ly2-30, 120, 60)}

      {shape("T_assemble",PX+840-60,  ly3-30, 120, 60)}
      {shape("GW_qual",   PX+1010-25, ly3-25,  50, 50, marker=True)}
      {shape("T_redo",    PX+1010-60, PY+360, 120, 60)}
      {shape("GW_qual_m", PX+1150-25, ly3-25,  50, 50)}
      {shape("T_done",    PX+1290-60, ly3-30, 120, 60)}

      {edge("F1",     (PX+60,  ly1),      (PX+155, ly1))}
      {edge("F_yes",  (PX+180, PY+50),    (PX+260, PY+50),(PX+260, PY+60), label="Да")}
      {edge("F_man",  (PX+180, ly1+25),   (PX+260, ly1+25),(PX+260,ly1), label="Нет")}
      {edge("F_tm",   (PX+380, PY+60),    (PX+470, PY+60),(PX+470, ly1-25))}
      {edge("F_mm",   (PX+380, ly1),      (PX+445, ly1))}
      {edge("F2",     (PX+495, ly1),      (PX+620, ly1),  (PX+620, ly2-30))}
      {edge("F3",     (PX+680, ly2),      (PX+755, ly2))}
      {edge("F_no",   (PX+780, PY+175),   (PX+780, PY+155),(PX+620, PY+155),(PX+620, PY+95), label="Нет")}
      {edge("F_fix",  (PX+620, PY+95),    (PX+620, ly2-30))}
      {edge("F_avail",(PX+805, ly2),      (PX+880, ly2), label="Да")}
      {edge("F4",     (PX+1000,ly2),      (PX+1030,ly2))}
      {edge("F5",     (PX+1150,ly2),      (PX+1150,ly2),(PX+840, ly2),(PX+840, ly3-30))}
      {edge("F6",     (PX+900, ly3),      (PX+985, ly3))}
      {edge("F_bad",  (PX+1010,PY+325),   (PX+1010,PY+360), label="Нет")}
      {edge("F_redo", (PX+1010,PY+360),   (PX+1150,PY+360),(PX+1150,ly3-25))}
      {edge("F_ok",   (PX+1035,ly3),      (PX+1125,ly3), label="Да")}
      {edge("F7",     (PX+1175,ly3),      (PX+1230,ly3))}
      {edge("F8",     (PX+1350,ly3),      (PX+1350,ly2),(PX+1180,ly2))}
      {edge("F9",     (PX+1300,ly2),      (PX+1340,ly2),(PX+1340,ly1))}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>

{FOOTER}'''
    save('d:/lavanda/docs/diagrams/bpmn_03_bouquet_assembly.bpmn', xml)


# ══════════════════════════════════════════════════════════════════
# BPMN 4 — Управление свежестью и ML-скидками
# 3 lanes: Планировщик | Inventory Service | ML-сервис
# ══════════════════════════════════════════════════════════════════
def bpmn_freshness():
    PX, PY, PW, PH = 150, 80, 1280, 460

    LH = PH // 3
    ly1 = PY + LH // 2        # Планировщик  ~153
    ly2 = PY + LH + LH // 2   # Inventory    ~307
    ly3 = PY + 2*LH + LH // 2 # ML-сервис   ~460

    xml = f'''{HEADER}

  <collaboration id="Collab_4">
    <participant id="Part_4" name="Управление свежестью и ML-скидками" processRef="Proc_Fresh"/>
  </collaboration>

  <process id="Proc_Fresh" isExecutable="false">
    <laneSet id="LS_4">
      <lane id="Ln_Sc" name="Планировщик (Scheduler)">
        <flowNodeRef>SE1</flowNodeRef>
        <flowNodeRef>EE1</flowNodeRef>
      </lane>
      <lane id="Ln_In" name="Inventory Service">
        <flowNodeRef>T1</flowNodeRef>
        <flowNodeRef>T2</flowNodeRef>
        <flowNodeRef>T3</flowNodeRef>
        <flowNodeRef>GW_ml</flowNodeRef>
        <flowNodeRef>T_upd</flowNodeRef>
        <flowNodeRef>GW_exp</flowNodeRef>
        <flowNodeRef>T_woff</flowNodeRef>
      </lane>
      <lane id="Ln_ML" name="ML-сервис (Forecast)">
        <flowNodeRef>T_ml1</flowNodeRef>
        <flowNodeRef>T_ml2</flowNodeRef>
      </lane>
    </laneSet>

    <startEvent id="SE1" name="Запуск 06:00"/>
    <task id="T1"    name="Выгрузить активные&#10;партии из БД"/>
    <task id="T2"    name="Рассчитать % свежести&#10;каждой партии"/>
    <task id="T3"    name="Обновить статус&#10;FRESH/FAIR/CRITICAL/EXPIRED"/>
    <task id="T_ml1" name="Анализ истории продаж&#10;и текущих остатков"/>
    <task id="T_ml2" name="Рассчитать скидку&#10;(0/10/20/30/50%)"/>
    <exclusiveGateway id="GW_ml"  name="ML-скидка&#10;больше текущей?" default="F_skip"/>
    <task id="T_upd" name="Обновить скидку&#10;Kafka: discount.updated"/>
    <exclusiveGateway id="GW_exp" name="Статус CRITICAL&#10;или EXPIRED?" default="F_end"/>
    <task id="T_woff" name="Сформировать список&#10;на списание + уведомление"/>
    <endEvent id="EE1" name="Задание завершено"/>

    <sequenceFlow id="F1"    sourceRef="SE1"    targetRef="T1"/>
    <sequenceFlow id="F2"    sourceRef="T1"     targetRef="T2"/>
    <sequenceFlow id="F3"    sourceRef="T2"     targetRef="T3"/>
    <sequenceFlow id="F4"    sourceRef="T3"     targetRef="T_ml1"/>
    <sequenceFlow id="F5"    sourceRef="T_ml1"  targetRef="T_ml2"/>
    <sequenceFlow id="F6"    sourceRef="T_ml2"  targetRef="GW_ml"/>
    <sequenceFlow id="F_upd" sourceRef="GW_ml"  targetRef="T_upd"  name="Да"/>
    <sequenceFlow id="F_skip" sourceRef="GW_ml" targetRef="GW_exp" name="Нет"/>
    <sequenceFlow id="F7"    sourceRef="T_upd"  targetRef="GW_exp"/>
    <sequenceFlow id="F_crit" sourceRef="GW_exp" targetRef="T_woff" name="Да"/>
    <sequenceFlow id="F_end" sourceRef="GW_exp" targetRef="EE1"   name="Нет"/>
    <sequenceFlow id="F8"    sourceRef="T_woff" targetRef="EE1"/>
  </process>

  <bpmndi:BPMNDiagram id="Diagram_4">
    <bpmndi:BPMNPlane id="Plane_4" bpmnElement="Collab_4">
      {shape("Part_4",  PX,    PY,    PW,   PH,   expanded=True, horizontal=True)}
      {shape("Ln_Sc",  PX+30, PY,    PW-30, LH,   horizontal=True)}
      {shape("Ln_In",  PX+30, PY+LH, PW-30, LH,   horizontal=True)}
      {shape("Ln_ML",  PX+30, PY+2*LH,PW-30,LH,   horizontal=True)}

      {shape("SE1",    PX+60-18,   ly1-18,  36, 36)}
      {shape("EE1",    PX+1220-18, ly1-18,  36, 36)}

      {shape("T1",     PX+200-60,  ly2-30, 120, 60)}
      {shape("T2",     PX+370-60,  ly2-30, 120, 60)}
      {shape("T3",     PX+540-60,  ly2-30, 120, 60)}
      {shape("GW_ml",  PX+850-25,  ly2-25,  50, 50, marker=True)}
      {shape("T_upd",  PX+850-60,  PY+LH+100,120,60)}
      {shape("GW_exp", PX+1020-25, ly2-25,  50, 50, marker=True)}
      {shape("T_woff", PX+1150-60, ly2-30, 120, 60)}

      {shape("T_ml1",  PX+620-60,  ly3-30, 120, 60)}
      {shape("T_ml2",  PX+760-60,  ly3-30, 120, 60)}

      {edge("F1",   (PX+60, ly1),    (PX+60, ly2),    (PX+140, ly2))}
      {edge("F2",   (PX+260,ly2),    (PX+310,ly2))}
      {edge("F3",   (PX+430,ly2),    (PX+480,ly2))}
      {edge("F4",   (PX+600,ly2),    (PX+620,ly2),    (PX+620,ly3-30))}
      {edge("F5",   (PX+680,ly3),    (PX+700,ly3))}
      {edge("F6",   (PX+820,ly3),    (PX+850,ly3),    (PX+850,ly2+25))}
      {edge("F_upd",(PX+850,ly2+25), (PX+850,PY+LH+100-30), label="Да")}
      {edge("F_skip",(PX+875,ly2),   (PX+995,ly2), label="Нет")}
      {edge("F7",   (PX+850,PY+LH+100),(PX+1020,PY+LH+100),(PX+1020,ly2+25))}
      {edge("F_crit",(PX+1045,ly2),  (PX+1090,ly2), label="Да")}
      {edge("F_end",(PX+1020,PY+LH+75),(PX+1220,PY+LH+75),(PX+1220,ly1), label="Нет")}
      {edge("F8",   (PX+1210,ly2),   (PX+1220,ly2),   (PX+1220,ly1))}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>

{FOOTER}'''
    save('d:/lavanda/docs/diagrams/bpmn_04_freshness_ml.bpmn', xml)


if __name__ == '__main__':
    bpmn_stock()
    bpmn_order()
    bpmn_bouquet()
    bpmn_freshness()
    print('\nВсе 4 BPMN файла созданы!')
    print('Откройте в bpmn.io (вкладка браузера) или Camunda Modeler.')
