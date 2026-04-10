W = 230

def cls(cid, name, attrs, methods, x, y, w=None):
    if w is None: w = W
    row, hdr, sep = 22, 28, 8
    h = hdr + len(attrs)*row + (sep + len(methods)*row if methods else 0)
    out = []
    out.append(f'<mxCell id="{cid}" value="{name}" style="swimlane;fontStyle=1;align=center;verticalAlign=top;childLayout=stackLayout;horizontal=1;startSize={hdr};fillColor=#dae8fc;strokeColor=#000000;rounded=0;fontSize=12;" vertex="1" parent="1"><mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')
    cy = hdr
    for i, a in enumerate(attrs):
        out.append(f'<mxCell id="{cid}_a{i}" value="{a}" style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;spacingLeft=6;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;fontSize=11;" vertex="1" parent="{cid}"><mxGeometry y="{cy}" width="{w}" height="{row}" as="geometry"/></mxCell>')
        cy += row
    if methods:
        out.append(f'<mxCell id="{cid}_sep" value="" style="line;strokeColor=#000000;fillColor=none;rotatable=0;points=[];portConstraint=eastwest;" vertex="1" parent="{cid}"><mxGeometry y="{cy}" width="{w}" height="{sep}" as="geometry"/></mxCell>')
        cy += sep
        for i, m in enumerate(methods):
            out.append(f'<mxCell id="{cid}_m{i}" value="{m}" style="text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;spacingLeft=6;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;fontSize=11;" vertex="1" parent="{cid}"><mxGeometry y="{cy}" width="{w}" height="{row}" as="geometry"/></mxCell>')
            cy += row
    return '\n'.join(out)

def edge(eid, src, tgt, label='', dashed=False):
    d = 'dashed=1;' if dashed else ''
    return f'<mxCell id="{eid}" value="{label}" style="edgeStyle=orthogonalEdgeStyle;rounded=0;{d}strokeColor=#000000;endArrow=open;endFill=0;startArrow=none;html=1;fontSize=11;" edge="1" source="{src}" target="{tgt}" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>'

def inh(eid, child, parent):
    return f'<mxCell id="{eid}" value="" style="edgeStyle=orthogonalEdgeStyle;rounded=0;strokeColor=#000000;endArrow=block;endFill=0;html=1;" edge="1" source="{child}" target="{parent}" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>'

def comp(eid, whole, part, label=''):
    return f'<mxCell id="{eid}" value="{label}" style="edgeStyle=orthogonalEdgeStyle;rounded=0;strokeColor=#000000;endArrow=open;endFill=0;startArrow=diamond;startFill=1;html=1;fontSize=11;" edge="1" source="{whole}" target="{part}" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>'

cells = []

# ROW 1
cells.append(cls('cat', 'Category', ['-name: String', '-isFloristic: Boolean'], [], 20, 20, 180))
cells.append(cls('disc', 'Discount', ['-promoCode: String', '-discountType: DiscountType', '-discountValue: BigDecimal', '-startDate: LocalDate', '-endDate: LocalDate', '-status: DiscountStatus'], ['+isValid(): Boolean', '+apply(amount: BigDecimal): BigDecimal'], 240, 20))
cells.append(cls('user', 'User', ['-username: String', '-email: String', '-passwordHash: String', '-role: UserRole', '-isActive: Boolean'], ['+authenticate(pwd: String): Boolean', '+getRole(): UserRole'], 510, 20))
cells.append(cls('emp', 'Employee', ['-fullName: String', '-position: String', '-department: Department', '-email: String', '-salary: BigDecimal', '-status: EmployeeStatus'], ['+isActive(): Boolean'], 780, 20))

# ROW 2 — Product hierarchy + FreshnessCalendar
cells.append(cls('prod', 'Product', ['-name: String', '-articleNumber: String', '-price: BigDecimal', '-quantity: Integer', '-status: ProductStatus', '-discountPercent: Integer'], ['+adjustQuantity(delta: int): void', '+getPrice(): BigDecimal'], 20, 230))
cells.append(cls('flor', 'FloristicProduct', ['-measurementUnit: MeasurementUnit', '-freshnessDays: Integer', '-minStock: Integer', '-isSeasonal: Boolean', '-season: Season'], ['+isLowStock(): Boolean'], 20, 510))
cells.append(cls('fc', 'FreshnessCalendar', ['-batchNumber: String', '-quantity: Integer', '-deliveryDate: LocalDate', '-expiryDate: LocalDate', '-freshnessStatus: FreshnessStatus', '-discountPercentage: Integer', '-temperatureCelsius: Double'], ['+calculateFreshness(): Double', '+isExpired(): Boolean'], 290, 350))

# ROW 2 — Bouquet side
cells.append(cls('btmpl', 'BouquetTemplate', ['-name: String', '-basePrice: BigDecimal', '-costPrice: BigDecimal', '-rating: Double', '-complexityLevel: Integer', '-isActive: Boolean'], ['+calculateMarkup(): BigDecimal'], 560, 230))
cells.append(cls('bing', 'BouquetIngredient', ['-materialName: String', '-ingredientType: IngredientType', '-quantity: Integer', '-unitPrice: BigDecimal', '-totalPrice: BigDecimal'], ['+calculateTotal(): BigDecimal'], 560, 490))
cells.append(cls('bouq', 'Bouquet', ['-name: String', '-isCustom: Boolean', '-totalPrice: BigDecimal', '-status: BouquetStatus', '-assembledAt: LocalDateTime'], ['+assemble(): void', '+complete(): void'], 830, 230, 220))
cells.append(cls('bitem', 'BouquetItem', ['-materialName: String', '-quantity: Integer', '-unitPrice: BigDecimal', '-totalPrice: BigDecimal'], ['+calculateTotal(): BigDecimal'], 830, 490, 220))

# ROW 3 — Order
cells.append(cls('ord', 'Order', ['-orderNumber: String', '-status: OrderStatus', '-customerName: String', '-deliveryDate: LocalDate', '-totalAmount: BigDecimal', '-finalAmount: BigDecimal', '-paymentMethod: PaymentMethod'], ['+create(): void', '+changeStatus(s: OrderStatus): void', '+calculateTotal(): BigDecimal'], 290, 640))
cells.append(cls('oi', 'OrderItem', ['-quantity: Integer', '-unitPrice: BigDecimal', '-totalPrice: BigDecimal', '-discountAmount: BigDecimal', '-isBouquetComponent: Boolean'], ['+calculateTotal(): BigDecimal'], 560, 770))

# EDGES
cells.append(inh('e_inh', 'flor', 'prod'))
cells.append(edge('e_cat_prod', 'cat', 'prod', '1 ──── *'))
cells.append(edge('e_flor_fc', 'flor', 'fc', '1 ──── *'))
cells.append(edge('e_disc_fc', 'disc', 'fc', '0..1', dashed=True))
cells.append(edge('e_emp_ord', 'emp', 'ord', '1 ──── *'))
cells.append(edge('e_usr_emp', 'user', 'emp', '', dashed=True))
cells.append(comp('e_ord_oi', 'ord', 'oi', '1..*'))
cells.append(comp('e_btmpl_bing', 'btmpl', 'bing', '1..*'))
cells.append(edge('e_btmpl_bouq', 'btmpl', 'bouq', '0..*'))
cells.append(comp('e_bouq_bitem', 'bouq', 'bitem', '1..*'))
cells.append(edge('e_bing_flor', 'bing', 'flor', '', dashed=True))
cells.append(edge('e_oi_prod', 'oi', 'prod', '', dashed=True))

xml = '<?xml version="1.0" encoding="UTF-8"?>\n<mxGraphModel dx="1400" dy="900" grid="0" gridSize="10" guides="0" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" pageWidth="1654" pageHeight="1169" math="0" shadow="0">\n  <root>\n    <mxCell id="0"/>\n    <mxCell id="1" parent="0"/>\n'
xml += '\n'.join(cells)
xml += '\n  </root>\n</mxGraphModel>'

with open('d:/lavanda/docs/diagrams/c14_class_diagram.drawio', 'w', encoding='utf-8') as f:
    f.write(xml)
print('done', len(xml), 'chars')
