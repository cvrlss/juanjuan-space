# 🥝MySQL高频重点手撕

## <span style="color:#2058a8">1.</span> <span style="color:#1c304b">如何查询年龄在 20～30 岁、状态为 1 的用户，按创建时间倒序取第一页 10 条？</span> <!-- q:15-2 -->

```sql
SELECT *
FROM t_user
WHERE age BETWEEN 20 AND 30 AND status = 1
ORDER BY create_time DESC, id DESC
LIMIT 10;
```

`BETWEEN` 包含两个端点。第一页的偏移量是 0，`LIMIT 10` 等价于 `LIMIT 0, 10`。

## <span style="color:#2058a8">2.</span> <span style="color:#1c304b">按手机号查询用户 ID 和用户名，如何创建覆盖索引，避免回表？</span> <!-- q:15-8 -->

假设 `t_user` 使用 InnoDB，`id` 是主键。给 `phone` 和 `username` 建联合索引即可。

```sql
CREATE INDEX idx_phone_username ON t_user (phone, username);

SELECT id, username
FROM t_user
WHERE phone = ?;
```

**覆盖索引**指查询需要的列都能从索引中取得。用 `phone` 定位后，索引里有 `username`，InnoDB 二级索引还保存了主键 `id`，通常可以直接返回结果。

## <span style="color:#2058a8">3.</span> <span style="color:#1c304b">如何统计每个部门的平均工资、最高工资和人数，平均工资保留两位小数？</span> <!-- q:15-3 -->

```sql
SELECT d.id, d.dept_name,
       ROUND(AVG(e.salary), 2) AS avg_salary,
       MAX(e.salary) AS max_salary,
       COUNT(e.id) AS emp_count
FROM dept AS d
LEFT JOIN emp AS e ON e.dept_id = d.id
GROUP BY d.id, d.dept_name;
```

用部门表做左表，就能保留没有员工的部门。**`COUNT(e.id)` 只统计匹配到的员工**，空部门人数为 0，平均工资和最高工资为 `NULL`。

## <span style="color:#2058a8">4.</span> <span style="color:#1c304b">如何查出 2025 年累计下单金额超过 1000 元的用户，并统计订单总数和总消费金额？</span> <!-- q:15-4 -->

```sql
SELECT user_id, COUNT(*) AS order_count,
       SUM(amount) AS total_amount
FROM `order`
WHERE create_time >= '2025-01-01'
  AND create_time <  '2026-01-01'
GROUP BY user_id
HAVING SUM(amount) > 1000;
```

**`WHERE` 先筛订单，`HAVING` 再筛用户**。结束时间写成小于下一年元旦，能覆盖 12 月 31 日全天。

## <span style="color:#2058a8">6.</span> <span style="color:#1c304b">扣库存时，如何在事务中查询 ID 为 100 的商品并加排他锁？</span> <!-- q:15-6 -->

InnoDB 中，按主键查到商品后，用 **`FOR UPDATE` 锁住这条记录**，其他事务修改同一行时需要等锁释放。

```sql
START TRANSACTION;

SELECT stock FROM product WHERE id = 100 FOR UPDATE;

UPDATE product
SET stock = stock - 1
WHERE id = 100 AND stock > 0;

-- 应用确认更新了 1 行后执行提交
COMMIT;
```

如果更新了 0 行，说明商品不存在或库存不足，应用应改走 `ROLLBACK` 分支。提交或回滚都会释放行锁。
