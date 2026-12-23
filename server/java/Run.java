import javax.tools.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.lang.reflect.*;

// Runs once inside a disposable sandbox. No user-provided paths or shell commands.
public final class Run {
    static final class Source extends SimpleJavaFileObject {
        final String code;
        Source(String code) {
            super(URI.create("string:///Solution.java"), Kind.SOURCE);
            this.code = code;
        }
        public CharSequence getCharContent(boolean ignore) { return code; }
        // A single source buffer may declare e.g. public class Main or Solution.
        public boolean isNameCompatible(String name, Kind kind) { return kind == Kind.SOURCE; }
    }

    public static void main(String[] args) throws Exception {
        String code = new String(System.in.readAllBytes(), StandardCharsets.UTF_8);
        Path dir = Files.createTempDirectory("classes");
        JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
        DiagnosticCollector<JavaFileObject> diagnostics = new DiagnosticCollector<>();
        try (var files = compiler.getStandardFileManager(diagnostics, Locale.ENGLISH, StandardCharsets.UTF_8)) {
            var options = List.of("-d", dir.toString(), "-classpath", dir.toString(), "-proc:none", "-g:lines,source");
            if (!compiler.getTask(null, files, diagnostics, options, null, List.of(new Source(code))).call()) {
                diagnostics.getDiagnostics().stream().filter(d -> d.getKind() == Diagnostic.Kind.ERROR).limit(8)
                    .forEach(d -> System.err.printf("第 %d 行，第 %d 列  %s%n", d.getLineNumber(), d.getColumnNumber(), d.getMessage(Locale.ENGLISH)));
                System.exit(2);
            }
        }
        try (var loader = new URLClassLoader(new URL[]{dir.toUri().toURL()}, ClassLoader.getPlatformClassLoader());
             var paths = Files.walk(dir)) {
            List<Method> mains = new ArrayList<>();
            for (Path file : paths.filter(p -> p.toString().endsWith(".class")).toList()) {
                String name = dir.relativize(file).toString().replace(File.separatorChar, '.').replaceFirst("\\.class$", "");
                if (name.equals("module-info")) continue;
                Class<?> type = Class.forName(name, false, loader);
                try {
                    Method method = type.getDeclaredMethod("main", String[].class);
                    if (Modifier.isPublic(method.getModifiers()) && Modifier.isStatic(method.getModifiers())
                            && method.getReturnType() == void.class) mains.add(method);
                } catch (NoSuchMethodException ignored) {}
            }
            if (mains.size() != 1) {
                System.err.println(mains.isEmpty() ? "请添加 public static void main(String[] args) 作为运行入口。"
                    : "存在多个 main 入口，请只保留一个。");
                System.exit(3);
            }
            Method main = mains.get(0);
            Thread.currentThread().setContextClassLoader(loader);
            main.setAccessible(true);
            try {
                main.invoke(null, (Object) new String[0]);
            } catch (InvocationTargetException ex) {
                Throwable cause = ex.getCause();
                System.err.println(cause);
                for (StackTraceElement frame : cause.getStackTrace()) {
                    if (frame.getClassName().equals("Run")) break;
                    if ("Solution.java".equals(frame.getFileName())) {
                        System.err.printf("  %s.%s  第 %d 行%n", frame.getClassName(), frame.getMethodName(), frame.getLineNumber());
                    }
                }
                System.exit(1);
            }
        }
    }
}
