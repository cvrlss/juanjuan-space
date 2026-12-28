# 🗄️MyBatis

## <span style="color:#2058a8">1.</span> <span style="color:#1c304b">MyBatis 查询有哪几种方式？</span> <!-- q:17-1 -->

**调用查询**有两种常见方式。底层都由 `SqlSession` 执行映射好的 SQL。

- **直接使用 SqlSession** 时，调用 `session.selectOne("com.example.UserMapper.selectById", 1)`，用语句 ID 查找映射。
- **使用 Mapper 接口**时，通过 `session.getMapper(UserMapper.class)` 拿到代理，再调用 `mapper.selectById(1)`。代理按接口和方法定位对应的映射。

SQL 可以写在 XML 里，也可以用注解写在 Mapper 接口上。例如下面的方法就能通过 Mapper 代理调用。

```java
@Select("SELECT id, username FROM t_user WHERE id = #{id}")
User selectById(@Param("id") int id);
```

## <span style="color:#2058a8">2.</span> <span style="color:#1c304b">`#{}` 和 `${}` 有什么区别？MyBatis 如何防止 SQL 注入？</span> <!-- q:17-0 -->

**普通参数值优先用 `#{}`，把 SQL 结构和参数值分开。**

| 写法 | 处理过程 | 使用场景 |
| --- | --- | --- |
| `#{}` | 生成占位符 `?`，通过 JDBC 的 `PreparedStatement` 按类型绑定参数 | 用户 ID、姓名、日期等值 |
| `${}` | 先把内容作为字符串拼入 SQL，可能改变语句结构 | 必须动态指定表名或排序列等标识符时，只能使用服务端白名单里的值 |

例如 `WHERE name = #{name}`，输入内容只会被当成姓名数据。动态排序时，先把前端传来的选项映射到允许的列名，再生成 SQL。
