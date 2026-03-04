# Database & Migrations Skill

## PostgreSQL Setup

- **PostgreSQL 15-alpine** via Docker (port 5433)
- Connection: `localhost:5433`, user `lavanda_user`, password `lavanda_password`
- Init script `init-multiple-databases.sh` creates all databases on first run

### Databases

| Database             | Service            |
|----------------------|--------------------|
| lavanda_orders       | order-service      |
| lavanda_inventory    | inventory-service  |
| lavanda_employees    | employee-service   |
| lavanda_discounts    | discount-service   |
| lavanda_bouquet      | bouquet-service    |
| lavanda_auth         | auth-service       |
| lavanda_finance      | (shared/planned)   |

## Liquibase Migrations

All Java services use **Liquibase** (XML format) for database migrations.

### File Structure

```
src/main/resources/db/changelog/
  db.changelog-master.xml          # Master changelog (includes all changesets)
  changeset-001-initial.xml        # First migration
  changeset-002-add-status.xml     # Subsequent migrations
  ...
```

### Master Changelog

```xml
<?xml version="1.0" encoding="UTF-8"?>
<databaseChangeLog
    xmlns="http://www.liquibase.org/xml/ns/dbchangelog"
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
    xsi:schemaLocation="http://www.liquibase.org/xml/ns/dbchangelog
        http://www.liquibase.org/xml/ns/dbchangelog/dbchangelog-latest.xsd">

    <include file="db/changelog/changeset-001-initial.xml"/>
    <include file="db/changelog/changeset-002-add-status.xml"/>
    <!-- Add new changesets here -->
</databaseChangeLog>
```

### Changeset Template

```xml
<?xml version="1.0" encoding="UTF-8"?>
<databaseChangeLog
    xmlns="http://www.liquibase.org/xml/ns/dbchangelog"
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
    xsi:schemaLocation="http://www.liquibase.org/xml/ns/dbchangelog
        http://www.liquibase.org/xml/ns/dbchangelog/dbchangelog-latest.xsd">

    <changeSet id="NNN-description" author="developer">
        <comment>Описание изменения на русском</comment>
        <createTable tableName="xxx">
            <column name="id" type="BIGINT" autoIncrement="true">
                <constraints primaryKey="true" nullable="false"/>
            </column>
            <column name="name" type="VARCHAR(255)">
                <constraints nullable="false"/>
            </column>
            <column name="created_at" type="TIMESTAMP" defaultValueComputed="CURRENT_TIMESTAMP"/>
        </createTable>
    </changeSet>
</databaseChangeLog>
```

### Rules

1. **Never modify existing changesets** — always create new ones
2. Use sequential numbering: `changeset-NNN-short-description.xml`
3. Each changeset file should have a unique `id` attribute
4. Include `<comment>` with a Russian description of the change
5. Add the new file to `db.changelog-master.xml`
6. `spring.jpa.hibernate.ddl-auto=none` — Liquibase manages all schema changes
7. Common column types: `BIGINT`, `VARCHAR(N)`, `TEXT`, `TIMESTAMP`, `BOOLEAN`, `NUMERIC(precision,scale)`
8. Use `<addColumn>`, `<dropColumn>`, `<modifyColumn>` for altering existing tables
9. Use `<addForeignKeyConstraint>` for foreign keys

### Adding a Column

```xml
<changeSet id="NNN-add-column-to-xxx" author="developer">
    <comment>Добавление столбца yyy в таблицу xxx</comment>
    <addColumn tableName="xxx">
        <column name="yyy" type="VARCHAR(100)">
            <constraints nullable="true"/>
        </column>
    </addColumn>
</changeSet>
```

## JPA Entity Mapping Conventions

- Table names: **snake_case** (e.g., `order_items`)
- Column names: **snake_case** (e.g., `created_at`)
- Java fields: **camelCase** (e.g., `createdAt`)
- Use `@Column(name = "snake_case_name")` explicitly
- Use `@Table(name = "table_name")` explicitly
- IDs: `@GeneratedValue(strategy = GenerationType.IDENTITY)` with `BIGINT autoIncrement`

## Redis

- **Redis 7-alpine** (port 6379)
- Used for caching in applicable services
- No authentication configured in development
