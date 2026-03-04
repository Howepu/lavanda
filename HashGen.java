import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
public class HashGen {
    public static void main(String[] args) {
        BCryptPasswordEncoder enc = new BCryptPasswordEncoder();
        System.out.println("admin123=" + enc.encode("admin123"));
        System.out.println("manager123=" + enc.encode("manager123"));
        System.out.println("cashier123=" + enc.encode("cashier123"));
    }
}
