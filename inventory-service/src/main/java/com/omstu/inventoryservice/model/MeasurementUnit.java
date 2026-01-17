package com.omstu.inventoryservice.model;

public enum MeasurementUnit {
    PIECE("шт."),
    METER("м"),
    KILOGRAM("кг"),
    BUNCH("пучок");

    private final String label;

    MeasurementUnit(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
