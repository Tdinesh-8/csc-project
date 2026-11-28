
import java.awt.Desktop;
import java.io.File;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.file.Path;

public class Launcher {
    public static void main(String[] args) throws Exception {

        Path launcher = Path.of(
            Launcher.class.getProtectionDomain()
                .getCodeSource().getLocation().toURI()
        ).getParent();

        Path appJar = launcher.resolve(
            "hostelmanagement-0.0.1-SNAPSHOT.jar"
        );

        Path javaExe = Path.of(
            System.getProperty("java.home"),
            "bin", "java.exe"
        );

        Process server = new ProcessBuilder(
            javaExe.toString(), "-jar", appJar.toString()
        ).redirectErrorStream(true)
         .redirectOutput(new File(
             System.getProperty("user.home"),
             "hostelmanagement.log"
         )).start();

        Runtime.getRuntime().addShutdownHook(
            new Thread(server::destroy)
        );

        boolean ready = false;

        for (int i = 0; i < 120; i++) {
            if (!server.isAlive()) break;

            try {
                HttpURLConnection connection =
                    (HttpURLConnection) URI.create(
                        "http://localhost:8080"
                    ).toURL().openConnection();

                connection.setConnectTimeout(1000);
                connection.setReadTimeout(1000);
                connection.connect();
                connection.disconnect();

                ready = true;
                break;
            } catch (Exception e) {
                Thread.sleep(1000);
            }
        }

        if (ready && Desktop.isDesktopSupported()) {
            Desktop.getDesktop().browse(
                URI.create("http://localhost:8080")
            );
        } else {
            server.destroy();
            throw new RuntimeException(
                "Server failed to start. Check hostelmanagement.log"
            );
        }

        server.waitFor();
    }
}
