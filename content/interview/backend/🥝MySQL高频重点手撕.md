# 🥝MySQL高频重点手撕

本MySQL高频重点手撕结合我自己25年12月-26年3月找实习的所有面试遇到的mysql手撕和群友们发给我的面经整理，包括题目&amp;answer

:::color2

## <span style="color:#2058a8">1.</span> <span style="color:#1c304b">实现行号功能，给用户表按年龄倒序生成连续行号，用窗口函数实现</span> <!-- q:15-0 -->

:::

```sql
Plain Text
SELECT 
    id, name, age,
    ROW_NUMBER() OVER(ORDER BY age DESC) AS rn
FROM t_user;
```

:::color2

## <span style="color:#2058a8">2.</span> <span style="color:#1c304b">有一个用户登录表user_login(uid,login_date)，写一个sql语句查出每个用户的最大连续登录天数</span> <!-- q:15-1 -->

:::

```sql
SELECT uid, MAX(cnt) AS max_continuous_day
FROM (
    SELECT 
        uid, login_date,
        DATE_SUB(login_date, INTERVAL ROW_NUMBER() OVER(PARTITION BY uid ORDER BY login_date) DAY) AS group_date,
        COUNT(*) OVER(PARTITION BY uid, DATE_SUB(login_date, INTERVAL ROW_NUMBER() OVER(PARTITION BY uid ORDER BY login_date) DAY)) AS cnt
    FROM user_login
    GROUP BY uid, login_date
) t
GROUP BY uid;
```

:::color2

## <span style="color:#2058a8">3.</span> <span style="color:#1c304b">一个user表，查询age为20~30，status=1的用户，按创建时间倒序，分页第一页每页10条</span> <!-- q:15-2 -->

:::

```sql
Plain Text
SELECT * FROM t_user 
WHERE age BETWEEN 20 AND 30 AND status = 1
ORDER BY create_time DESC
LIMIT 0,10;
```

:::color2

## <span style="color:#2058a8">4.</span> <span style="color:#1c304b">有三个表，员工表emp(id, name, dept_id, salary, entry_time)，部门表dept(id, dept_name, parent_id)，订单表order(id, user_id, order_no, amount, create_time, status)，要查询每个部门的平均工资、最高工资、人数，平均工资保留2位小数</span> <!-- q:15-3 -->

:::

```sql
SELECT
  d.id dept_id,
  d.dept_name,
  COUNT(e.id) emp_num,
  ROUND(AVG(e.salary),2) avg_salary,
  MAX(e.salary) max_salary,
  MIN(e.salary) min_salary
FROM dept d
LEFT JOIN emp e ON d.id = e.dept_id
GROUP BY d.id, d.dept_name
HAVING AVG(e.salary) > 6000
ORDER BY avg_salary DESC;
```

:::color2

## <span style="color:#2058a8">5.</span> <span style="color:#1c304b">还是这三个表，你继续查询一下2025 年下单金额大于 1000 的用户，附带订单总数、总消费金额</span> <!-- q:15-4 -->

:::

```sql
SELECT
  u.id,
  u.username,
  COUNT(o.id) order_count,
  SUM(o.amount) sum_amount
FROM t_user u
LEFT JOIN `order` o 
  ON u.id = o.user_id
  AND o.create_time BETWEEN '2025-01-01' AND '2025-12-31'
GROUP BY u.id, u.username
HAVING SUM(o.amount) > 1000;
```

:::warning

## <span style="color:#2058a8">6.</span> <span style="color:#1c304b">用sql语句模拟一下死锁，写出两条互相等待行锁的事务 SQL</span> <!-- q:15-5 -->

:::

<strong>事务1</strong>

```sql
START TRANSACTION;
UPDATE account SET balance=balance-10 WHERE id=1;
UPDATE account SET balance=balance+10 WHERE id=2;
```

<strong>事务2</strong>

```sql
START TRANSACTION;
UPDATE account SET balance=balance-10 WHERE id=2;
UPDATE account SET balance=balance+10 WHERE id=1;
```

:::color2

## <span style="color:#2058a8">7.</span> <span style="color:#1c304b">假设一个库存扣减场景，实现事务中查询id=100的商品并加排他锁</span> <!-- q:15-6 -->

:::

```sql
-- 事务内执行
START TRANSACTION;
SELECT * FROM product WHERE id=100 FOR UPDATE;
-- 后续库存扣减逻辑
COMMIT;
```

:::warning

## <span style="color:#2058a8">8.</span> <span style="color:#1c304b">编写一个转账事务，A扣100元B加100元，要有异常回滚逻辑</span> <!-- q:15-7 -->

:::

```sql
START TRANSACTION;
-- A扣钱
UPDATE account SET balance = balance - 100 WHERE user_id = 1;
-- B加钱
UPDATE account SET balance = balance + 100 WHERE user_id = 2;
COMMIT;
-- 业务异常执行 ROLLBACK;
```

:::color2

## <span style="color:#2058a8">9.</span> <span style="color:#1c304b">sql语句‘SELECT id,username FROM t_user WHERE phone=?’，创建覆盖索引，避免回表</span> <!-- q:15-8 -->

:::

```sql
Plain Text
CREATE INDEX idx_phone_cover ON t_user(phone,id,username);
```
