# Testing Skill

## Java Services

### Unit Tests

All Java services include `spring-boot-starter-test`. Tests live in `src/test/java/` mirroring the main source structure.

```java
@SpringBootTest
class XxxServiceImplTest {

    @MockBean
    private XxxRepository xxxRepository;

    @Autowired
    private XxxService xxxService;

    @Test
    void shouldReturnAllItems() {
        // given
        when(xxxRepository.findAll(any(Pageable.class)))
            .thenReturn(new PageImpl<>(List.of(testEntity())));

        // when
        Page<XxxDto> result = xxxService.findAll(PageRequest.of(0, 10));

        // then
        assertThat(result.getContent()).hasSize(1);
    }
}
```

### Integration Tests (discount-service)

discount-service uses **Testcontainers** for integration tests with a real PostgreSQL instance:

```java
@SpringBootTest
@Testcontainers
class DiscountIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }
}
```

### Controller Tests

```java
@WebMvcTest(XxxController.class)
class XxxControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private XxxService xxxService;

    @Test
    void shouldReturnOk() throws Exception {
        when(xxxService.findById(1L)).thenReturn(testDto());

        mockMvc.perform(get("/api/xxx/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("test"));
    }
}
```

### Running Java Tests

```bash
# All services
mvnw.cmd test

# Specific service
cd order-service
../mvnw.cmd test

# Skip tests during build
mvnw.cmd package -DskipTests
```

## Conventions

- Use descriptive test method names: `shouldDoSomething_whenCondition`
- Follow **given/when/then** (AAA) pattern in test bodies
- Mock external dependencies, don't call real services
- Test both happy paths and error cases
- Comments in tests can be in Russian
