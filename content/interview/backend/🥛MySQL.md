# 🥛MySQL

## <span style="color:#2058a8">1.</span> <span style="color:#1c304b">MySQL中如何定位慢查询？如果SQL语句执行很慢，如何分析和优化？</span> <!-- q:16-0 -->

:::color2

1. <strong>定位慢查询</strong>：<br> a. <span style="color:#096956">开启慢查询日志</span>。设置long_query_time阈值（2秒），分析慢查询日志。<br> b. <span style="color:#096956">使用</span><span style="color:#096956">EXPLAIN</span><span style="color:#096956">分析执行计划。</span>观察是否使用索引、扫描行数、Extra信息。<br> c. 通过SHOW PROFILE或performance_schema查看SQL各阶段耗时。
2. 分析和优化：<br> a. <span style="color:#096956">检查是否命中索引</span>，EXPLAIN中key为NULL表示未用索引，需添加或优化索引。<br> b. <span style="color:#096956"><strong>避免全表扫描</strong></span>，为WHERE、JOIN、ORDER BY字段创建合适索引。<br> c. 优化SQL写法，<span style="color:#096956">避免</span><span style="color:#096956">SELECT \*</span>、函数操作索引列、隐式类型转换等。<br> d. 分析数据量，若数据量过大，考虑<span style="color:#096956">分库分表</span>或归档历史数据。<br> e. 检查锁竞争，使用SHOW PROCESSLIST查看是否有锁等待。

:::

## <span style="color:#2058a8">2.</span> <span style="color:#1c304b">排查慢SQL用explain分析执行计划，主要关注哪些字段？</span> <!-- q:16-1 -->

:::warning

使用 EXPLAIN 分析执行计划时，主要关注以下字段：

- <span style="color:#995409">type：</span>表示连接类型，从好到差依次为 system、const、eq_ref、ref、range、index、ALL。至少应达到 range 级别，<span style="color:#995409">避免 </span><span style="color:#995409">ALL</span><span style="color:#995409"> 全表扫描</span>。
- <span style="color:#995409">key</span>：实际使用的索引。<span style="color:#995409"><strong>如果为 NULL，则没有使用索引。</strong></span>
- <span style="color:#995409">key_len</span>：使用的索引键长度，越短越好，可判断是否使用了联合索引的全部或部分。
- <span style="color:#995409">rows：</span>预估需要扫描的行数，越小越好。
- <span style="color:#995409">Extra</span>：额外信息，常见的有 Using index（覆盖索引）、Using where（使用 where 条件过滤）、Using index condition（索引下推）

:::

## <span style="color:#2058a8">3.</span> <span style="color:#1c304b">MySQL有哪些索引</span> <!-- q:16-2 -->

按数据结构维度分：

:::info

- <strong>BTree 索引</strong>：MySQL 里默认和最常用的索引类型。<span style="color:#2058a8">只有叶子节点存储 value，非叶子节点只有指针和 key。存储引擎 MyISAM 和 InnoDB 实现 BTree 索引都是使用 B+Tree</span>。
- 哈希索引：类似键值对的形式，一次即可定位。
- RTree 索引：一般不会使用，仅支持 geometry 数据类型，优势在于范围查找，效率较低，通常使用搜索引擎如 ElasticSearch 代替。
- 全文索引：对文本的内容进行分词，进行搜索。目前只有 CHAR、VARCHAR ，TEXT 列上可以创建全文索引。一般不会使用，效率较低，通常使用搜索引擎如 ElasticSearch 代替。<br>按底层存储方式角度分：
- <span style="color:#2058a8">聚簇索引</span>：<span style="color:#2058a8">索引结构和数据一起存放</span>的索引，InnoDB 中的主键索引就属于聚簇索引。
- <span style="color:#2058a8">非聚簇索引</span>：<span style="color:#2058a8">索引结构和数据分开存放</span>的索引，二级索引就属于非聚簇索引。MySQL 的 MyISAM 引擎，不管主键还是非主键，使用的都是非聚簇索引。<br>按应用维度分：
- 主键索引：<span style="color:#2058a8">加速查询 + 列值唯一（不可以有 NULL）</span>+ 表中只有一个。
- 普通索引：仅加速查询。
- 唯一索引：<span style="color:#2058a8">加速查询 + 列值唯一（可以有 NULL）。</span>
- 覆盖索引：一个索引包含（或者说覆盖）所有需要查询的字段的值。
- <span style="color:#2058a8"><strong>联合索引</strong></span>：多列值组成一个索引，专门用于组合搜索，其效率大于索引合并。
- 全文索引：对文本的内容进行分词，进行搜索。目前只有 CHAR、VARCHAR ，TEXT 列上可以创建全文索引。一般不会使用，效率较低，通常使用搜索引擎如 ElasticSearch 代替。
- 前缀索引：对文本的前几个字符创建索引，相比普通索引建立的数据更小，因为只取前几个字符。

:::

## <span style="color:#2058a8">4.</span> <span style="color:#1c304b">MySQL索引什么时候会失效？</span> <!-- q:16-3 -->

:::warning

1. <span style="color:#995409"><strong>对索引列使用了函数或计算</strong></span>，比如说 WHERE SUBSTR(name,1,3)='abc' 或 WHERE age+1=10。
2. <span style="color:#995409"><strong>隐式类型转换</strong></span>，字符串字段与数字比较：WHERE varchar_col = 123。
3. 使用不等于操作符（&lt;&gt; 或 !=）可能导致索引失效（有时取决于优化器）。
4. <span style="color:#995409">使用 </span><span style="color:#995409">LIKE</span><span style="color:#995409"> 以通配符开头</span>，如 LIKE '%abc'。
5. 使用 OR 连接的条件中，如果其中一个条件没有索引，则整个查询可能不走索引（除非使用覆盖索引或索引合并）。
6. <span style="color:#995409">联合索引未遵循最左前缀原则</span>，举个栗子，索引 (a,b,c)，查询条件中未包含 a 则索引失效。

:::

## <span style="color:#2058a8">5.</span> <span style="color:#1c304b">MySQL事务隔离级别？默认的隔离级别是什么？</span> <!-- q:16-4 -->

:::info

- 事务隔离级别：
  - <span style="color:#2058a8">读未提交</span>：可能脏读、不可重复读、幻读。
  - <span style="color:#2058a8">读已提交：</span>避免脏读，但可能不可重复读、幻读。
  - <span style="color:#2058a8">可重复读</span>：MySQL默认级别，避免脏读、不可重复读，但可能幻读。
  - <span style="color:#2058a8">可串行化：</span>最高级别，强制事务串行执行，避免所有问题，但并发性能差。
- 默认事务隔离级别<span style="color:#2058a8"><strong>是可重复读</strong></span>

:::

## <span style="color:#2058a8">6.</span> <span style="color:#1c304b">MySQL索引数据结构？为什么使用B+树而不是B树、二叉树或哈希表?</span> <!-- q:16-5 -->

:::info

- MySQL索引（主要是InnoDB）使用<span style="color:#2058a8">B+树</span>作为数据结构。
- 为什么选B+树：
  - <span style="color:#2058a8">相比B树：B+树所有数据存储在叶子节点，非叶子节点只存索引，查询更稳定（每次都要到叶子），且叶子节点形成有序链表，范围查询效率高。</span>
  - 相比二叉树：二叉树在数据量大时树高过高， 磁盘I/O次数多，B+树是多路搜索树，<span style="color:#2058a8"><strong>矮胖</strong></span>，减少I/O。
  - 相比哈希表：哈希表仅支持等值查询，不支持范围查询和排序，<span style="color:#2058a8"><strong>B+树支持范围查询和排序</strong></span>。
  - 磁盘I/O优化：B+树节点大小通常设为页大小（16KB），一次I/O能加载更多数据，减少磁盘访问次数。

:::

## <span style="color:#2058a8">7.</span> <span style="color:#1c304b">什么是聚簇索引什么是非聚簇索引？它们有什么区别</span> <!-- q:16-6 -->

:::info

- <strong>聚簇索引</strong>：<span style="color:#2058a8"><strong>将数据行和索引存储在一起，索引的叶子节点直接包含完整行数据。</strong></span>InnoDB中，主键索引即为聚簇索引。
- 非聚簇索引（二级索引）：<span style="color:#2058a8"><strong>索引的叶子节点只包含索引列和主键值，不包含完整行数据。</strong></span>
- 区别：
  - <span style="color:#2058a8">聚簇索引每个表只能有一个，非聚簇索引可以有多个。</span>
  - 聚簇索引的查询速度快（直接获取数据），但插入和更新可能引起页分裂。
  - 非聚簇索引查询时可能需要回表（通过主键查找聚簇索引）。

:::

## <span style="color:#2058a8">8.</span> <span style="color:#1c304b">什么是回表查询（数据库查询什么情况下会回表）？什么是覆盖索引？</span> <!-- q:16-7 -->

:::info

- <strong>回表查询</strong>：当使用非聚簇索引查询时，如果<span style="color:#2058a8">查询的列不在索引中，需要先通过索引找到主键</span>，再通过主键到聚簇索引中获取完整行数据，这个过程称为回表。
- 覆盖索引：如果<span style="color:#2058a8">索引包含了查询所需的所有列</span>，则无需回表，直接从索引中获取数据，称为覆盖索引。如：联合索引（a,b）且查询SELECT a,b FROM table WHERE a=1，此时索引覆盖。

:::

## <span style="color:#2058a8">9.</span> <span style="color:#1c304b">最左前缀原则是什么？联合索引（a,b,c）生效的条件有哪些</span> <!-- q:16-8 -->

:::info

- <strong>最左前缀原则</strong>：联合索引的查询必须<span style="color:#2058a8"><strong>从索引的最左列开始，不能跳过中间的列，否则后面的列无法使用索引。</strong></span>
- 联合索引（a,b,c）生效条件：
  - 查询条件中包含a时，才能使用该索引。
  - 如果只包含a，则使用a列索引。
  - 如果包含a和b，则使用a和b部分。
  - 如果包含a、b、c，则全部使用。
  - 如果条件中跳过b（只包含a和c），则只能使用a列索引，c列无法使用。
  - 范围查询（&gt;、&lt;、between）会导致后面的列失效，如WHERE a=1 AND b&gt;2 AND c=3，则c无法使用索引。

:::

## <span style="color:#2058a8">10.</span> <span style="color:#1c304b">水平分表和垂直分表有什么区别？四种拆法各解决什么问题？</span> <!-- q:16-9 -->

:::warning

**水平拆分是按行拆，垂直拆分是按列或业务拆。分库是拆成多个数据库，分表是拆成多张表。**

| 类型 | 拆分依据 | 举例 | 解决的问题 |
| --- | --- | --- | --- |
| 水平分表 | 按数据行拆分 | 用户表按 ID 奇偶拆成两张表 | 单表数据量过大 |
| 水平分库 | 按数据行拆分 | 用户数据按 ID 奇偶拆到两个数据库 | 单库数据量、并发压力过大 |
| 垂直分表 | 按字段拆分 | 用户表拆成用户基本信息表和用户详情表 | 单表字段过多、数据行过大 |
| 垂直分库 | 按业务拆分 | 拆成用户库、订单库、商品库 | 业务耦合、单库压力过大 |

:::

## <span style="color:#2058a8">11.</span> <span style="color:#1c304b">MySQL一张表最多存多大的数据？怎么计算的</span> <!-- q:16-10 -->

:::info

MySQL 一张表的数据大小理论上受限于操作系统的文件大小上限以及存储引擎的限制。以 InnoDB 为例：

1. 表空间文件（.ibd）最大可达到<span style="color:#2058a8"><strong> 64TB</strong></span>（取决于页大小和文件系统）。InnoDB 的页大小默认为 16KB，每个表空间最多可容纳 2<sup>32 个页，因此理论最大容量为 16KB \* 2</sup>32 = 64TB。
2. 实际限制还受操作系统文件大小限制（ ext4 最大单个文件 16TB）、MySQL 配置等因素影响。
3. 计算方式<span style="color:#2058a8">：数据大小 = 行大小 × 行数。</span>行大小受列类型限制，实际表大小取决于数据量。但 InnoDB 表空间可以自动扩展，只要磁盘空间允许，可以存储海量数据。

:::

## <span style="color:#2058a8">12.</span> <span style="color:#1c304b">分库分表主要解决什么问题？</span> <!-- q:16-11 -->

:::info

**分库分表是应对大数据量、高并发场景的数据库拆分策略。** 先看瓶颈在一张表还是整个库。分表后，多张表可以放在同一个库里，也可以放在不同库里。

:::

## <span style="color:#2058a8">13.</span> <span style="color:#1c304b">什么是脏读、不可重复读、幻读？</span> <!-- q:16-12 -->

:::info

- <strong>脏读</strong>：<span style="color:#2058a8"><strong>一个事务读取到另一个事务未提交的数据</strong></span>。
- 不可重复读：同一事务内两次读取同一数据，结果不一致（因<span style="color:#2058a8"><strong>其他事务修改并提交</strong></span>）。
- 幻读：同一事务内两次查询得到的记录数不同（<span style="color:#2058a8"><strong>因其他事务插入或删除</strong></span>）。

:::

## <span style="color:#2058a8">14.</span> <span style="color:#1c304b">事务的四大特性（ACID）分别是什么</span> <!-- q:16-13 -->

:::info

1. <span style="color:#2058a8">原子性</span>（Atomicity）：事务中的所有操作要么全部成功，要么全部失败回滚。
2. <span style="color:#2058a8">一致性</span>（Consistency）：事务执行前后，数据库完整性约束不被破坏。
3. <span style="color:#2058a8">隔离性</span>（Isolation）：并发事务之间互不干扰，通过隔离级别实现。
4. <span style="color:#2058a8">持久性</span>（Durability）：事务提交后，修改永久保存到数据库。

:::

## <span style="color:#2058a8">15.</span> <span style="color:#1c304b">MySQL事务四大特性的实现怎么保证的？</span> <!-- q:16-14 -->

:::color2

1. <strong>原子性（Atomicity）</strong>：通过 undo log 实现。事务执行过程中记录回滚日志，如果事务失败或回滚，利用 undo log 恢复到修改前的状态。
2. 一致性（Consistency）：通过原子性、隔离性、持久性以及约束（外键、唯一性）共同保证。事务前后数据符合完整性约束。
3. 隔离性（Isolation）：通过 锁机制 和 MVCC（多版本并发控制） 实现。InnoDB 使用行锁、间隙锁等防止脏读、不可重复读、幻读，并提供四种隔离级别（读未提交、读已提交、可重复读、串行化）。MVCC 通过隐藏字段（DB_TRX_ID、DB_ROLL_PTR）和 undo log 构造历史版本，实现非锁定读。
4. 持久性（Durability）：通过 redo log 实现。事务提交时，先将修改记录写入 redo log（顺序写），再异步刷盘到数据文件，保证即使宕机也能通过 redo log 恢复已提交的事务。

:::

## <span style="color:#2058a8">16.</span> <span style="color:#1c304b">binlog、undolog和redolog的区别？事务中隔离性是如何保证的（MVCC)</span> <!-- q:16-15 -->

:::color2

1. <strong>binlog（二进制日志）</strong>：MySQL Server层日志，记录所有修改操作（逻辑日志），用于主从复制和数据恢复。
2. redolog（重做日志）：InnoDB特有，物理日志，记录数据页的修改，用于崩溃恢复。
3. undolog（回滚日志）：InnoDB特有，逻辑日志，记录数据修改前的值，用于事务回滚和多版本并发控制（MVCC）。
4. 隔离性如何保证（MVCC）：<br> a. MVCC（多版本并发控制）通过每行记录的隐藏列（事务ID、回滚指针）和Read View实现。<br> b. 在可重复读隔离级别下，事务开始时创建Read View，查询时只读取版本早于该视图的已提交数据，避免脏读和不可重复读。<br> c. 通过undolog构建历史版本链，实现非锁定读

:::

## <span style="color:#2058a8">17.</span> <span style="color:#1c304b">具体讲一下redolog、undolog的作用</span> <!-- q:16-16 -->

:::info

- <strong>redo log</strong>：用于保证事务的持久性。记录的是物理修改（举个栗子，对某个数据页的某行做了什么修改）。事务提交时，必须先将 redo log 写入磁盘。当数据库宕机重启时，<span style="color:#2058a8">通过 redo log 重做已提交但未刷盘的数据</span>，恢复数据到最新状态。
- undo log：用于保证事务的原子性和实现 MVCC。记录的是逻辑修改的逆操作（比如说插入对应删除，更新对应反向更新）。当事务回滚时，通过 undo log 将数据恢复到事务开始前的状态。同时，在 MVCC 中，undo log 用于构建旧版本数据，供其他事务读取快照。

:::

## <span style="color:#2058a8">18.</span> <span style="color:#1c304b">主从复制是如何实现的？什么是读写分离？</span> <!-- q:16-17 -->

:::color2

- 主从复制原理：
  - 主库将数据变更写入binlog。
  - 从库的I/O线程连接到主库，请求binlog，并将其写入本地relay log（中继日志）。
  - 从库的SQL线程读取relay log，重放日志中的操作，实现数据同步。
- 读写分离：基于主从复制，将写操作指向主库，读操作（SELECT）指向从库，分摊主库压力，提高并发能力。需注意数据延迟和事务一致性。

:::

## <span style="color:#2058a8">19.</span> <span style="color:#1c304b">比如说我现在有一个联合索引，联合索引的话有三个字段ABC，都是结构化的字段。比如说都是一些ID联合起来。比如我现在select这里面的一些数据，它的条件是A等于多少，并且C大于多少，他能用到这个索引吗？</span> <!-- q:16-18 -->

:::info

对于联合索引 (A, B, C)，查询条件为 A = ? AND C &gt; ? 时，根据最左前缀原则，只能用到索引的 A 部分，因为跳过了 B 字段。具体来说：

- 索引会先根据 A 定位到满足条件的范围，然后在这些索引项中，B 是无序的，因此无法直接利用 C 进行过滤，需要回表或在存储引擎层通过索引下推（ICP）对 C 条件进行判断，但本质上还是无法避免扫描 A 范围内所有记录。因此，可以部分用到索引，但效率取决于 A 的选择性。

:::

## <span style="color:#2058a8">20.</span> <span style="color:#1c304b">有a,b的联合索引。 where a between 0 and 1 AND b between 0 and 1能不能用到索引，能用到哪些</span> <!-- q:16-19 -->

:::info

联合索引 (a, b)，查询条件 WHERE a BETWEEN 0 AND 1 AND b BETWEEN 0 AND 1 中，a 是范围条件。根据最左前缀原则，可以使用索引，但只有 a 部分能充分利用索引进行范围扫描，b 部分无法直接用于过滤，因为 a 是范围后，b 的排序已经无序。具体来说：

1. 索引用于快速定位 a 在 [0,1] 范围内的所有记录，然后在其中对 b 进行过滤（可能是回表或索引下推）。如果支持索引下推（ICP），b 的条件会在存储引擎层利用索引判断，减少回表次数，但本质上还是无法避免扫描 a 范围内的所有索引项。
2. 如果 a 的选择性较好，索引效率仍然较高；如果 a 范围很大，则可能需要扫描大量数据。

:::

## <span style="color:#2058a8">21.</span> <span style="color:#1c304b">MySQL和Redis的区别</span> <!-- q:16-20 -->

:::info

- <strong>存储介质</strong>：MySQL基于<span style="color:#2058a8">磁盘</span>（内存+磁盘），Redis基于<span style="color:#2058a8">内存</span>（可持久化）。
- 数据模型：MySQL是关系型数据库，支持SQL、事务、复杂查询；Redis是键值存储，支持多种数据结构，但不支持SQL。
- 性能：<span style="color:#2058a8">Redis读写性能极高</span>（<span style="color:#2058a8">微秒级</span>），MySQL相对较慢（<span style="color:#2058a8">毫秒级</span>）。
- 持久化：<span style="color:#2058a8">MySQL默认持久化，Redis需配置持久化</span>，可能丢数据。
- 适用场景：MySQL用于结构化数据存储、复杂查询；Redis用于缓存、计数器、实时排行榜等。

:::

## <span style="color:#2058a8">22.</span> <span style="color:#1c304b">sql语句中union和union all有什么区别？（面百度遇到过的）</span> <!-- q:16-21 -->

:::info

- <strong>UNION</strong>：用于合并两个或多个 SELECT 语句的结果集，并自动去除重复的行（对结果进行 distinct 操作）。性能相对较低，因为需要排序和去重。
- UNION ALL：也用于合并结果集，但保留所有行，包括重复行。性能更高，因为没有去重开销。

:::

## <span style="color:#2058a8">5.</span> <span style="color:#1c304b">如何查询每个班级成绩第二名的学生 ID？</span> <!-- q:16-22 -->

先按班级分组，再按成绩从高到低排名。假设同分并列，要求返回**第二高分的所有学生**，用 MySQL 8.0 及以上的 `DENSE_RANK()`。

```sql
SELECT student_id
FROM (
    SELECT student_id,
           DENSE_RANK() OVER (
               PARTITION BY class_id ORDER BY score DESC
           ) AS rk
    FROM students
    WHERE score IS NOT NULL
) AS ranked
WHERE rk = 2;
```

例如成绩为 100、100、90，`DENSE_RANK()` 排成 1、1、2，`RANK()` 排成 1、1、3。若每班只取排序后的第二个人，改用 `ROW_NUMBER()`，按 `score DESC, student_id ASC` 排序来打破并列。
