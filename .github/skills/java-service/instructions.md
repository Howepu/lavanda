# Java / Spring Boot Microservice Skill

## Technology Stack

- **Java 21**, **Spring Boot 3.5.5**, **Spring Cloud 2025.0.0**
- Spring Data JPA + Hibernate 6.x + PostgreSQL 15
- **Liquibase** for database migrations (XML changelogs)
- **Lombok** for boilerplate reduction
- **SpringDoc OpenAPI** for API documentation
- Spring Boot Starter Validation, Actuator
- **Maven** as build tool

## Package Structure

All services (except inventory-service) use the base package `com.omstu.lavanda.{service}`:

```
com.omstu.lavanda.{service}/
  ├── controller/      # REST controllers
  ├── service/         # Service interfaces
  │   └── impl/        # Service implementations
  ├── repository/      # Spring Data JPA repositories
  ├── model/           # JPA entity classes
  ├── dto/             # Data Transfer Objects
  ├── mapper/          # Entity ↔ DTO mappers
  ├── config/          # Configuration classes
  └── exception/       # Custom exceptions & error handlers
```

> **Exception:** inventory-service uses `com.omstu.inventoryservice` as its base package.

## Code Style & Patterns

### Controllers

```java
@RestController
@RequestMapping("/api/...")
@RequiredArgsConstructor
@Tag(name = "...", description = "...")
@Slf4j
public class XxxController {

    private final XxxService xxxService;

    @GetMapping
    @Operation(summary = "...", description = "...")
    @ApiResponse(responseCode = "200", description = "...")
    public ResponseEntity<Page<XxxDto>> getAll(Pageable pageable) {
        return ResponseEntity.ok(xxxService.findAll(pageable));
    }
}
```

### Service Layer

Use the **Interface + Implementation** pattern:

```java
// Service interface
public interface XxxService {
    Page<XxxDto> findAll(Pageable pageable);
    XxxDto findById(Long id);
    XxxDto create(CreateXxxDto dto);
}

// Implementation
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@Slf4j
public class XxxServiceImpl implements XxxService {

    private final XxxRepository xxxRepository;
    private final XxxMapper xxxMapper;

    @Override
    public Page<XxxDto> findAll(Pageable pageable) {
        return xxxRepository.findAll(pageable).map(xxxMapper::toDto);
    }

    @Override
    @Transactional
    public XxxDto create(CreateXxxDto dto) {
        log.info("Создание нового ...: {}", dto);
        Xxx entity = xxxMapper.toEntity(dto);
        return xxxMapper.toDto(xxxRepository.save(entity));
    }
}
```

### Entities

```java
@Entity
@Table(name = "xxx")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Xxx {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false)
    private String name;
}
```

### DTOs

Use separate DTOs for create/update/response with Lombok `@Builder`:

```java
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class XxxDto { ... }

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateXxxDto { ... }
```

### Mappers

- **order-service:** Hand-written `@Component` mapper classes
- **inventory-service, bouquet-service, employee-service:** **MapStruct** 1.5.5 with `@Mapper(componentModel = "spring")`

When adding to a service, follow the mapper pattern already used in that service.

### Transactions

- Use `@Transactional(readOnly = true)` at class level on service implementations
- Use `@Transactional` on individual write methods to override the class-level read-only

### Pagination

- Use Spring Data `Page<T>` with `Pageable` parameters
- Return `Page<XxxDto>` from controllers

### Logging

- Use `@Slf4j` annotation from Lombok
- Write log messages in **Russian**
- Example: `log.info("Создание нового заказа: {}", orderDto);`

### Error Handling

- Create custom exception classes in the `exception/` package
- Use `@RestControllerAdvice` for global exception handling
- Return structured error responses

### Swagger / OpenAPI

Every controller and endpoint must have:
- `@Tag` on the controller class
- `@Operation(summary = "...", description = "...")` on each endpoint
- `@ApiResponse` annotations for each response code
- `@Parameter` annotations on method parameters where relevant

### Validation

- Use `@Valid` on request body parameters
- Use Jakarta Validation annotations (`@NotNull`, `@NotBlank`, `@Size`, etc.) on DTO fields

## Configuration

Application properties are in `src/main/resources/application.properties` (or `.yml`):

```properties
server.port=808X
server.servlet.context-path=/xxx-service
spring.datasource.url=jdbc:postgresql://localhost:5433/lavanda_xxx
spring.datasource.username=lavanda_user
spring.datasource.password=lavanda_password
spring.jpa.hibernate.ddl-auto=none
spring.liquibase.change-log=classpath:db/changelog/db.changelog-master.xml
```

## Database Migrations

- Located in `src/main/resources/db/changelog/`
- Master changelog: `db.changelog-master.xml`
- Individual changelogs: `changeset-NNN-description.xml`
- **Always** use Liquibase for schema changes — never rely on `ddl-auto`
