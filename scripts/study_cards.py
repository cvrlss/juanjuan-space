"""Group study prompts without rewriting their Markdown or D1 keys."""
import re
from build_bank import plain, Text
from topic_layouts import LAYOUTS

# Permanent question IDs (zero-based suffixes), independent of display order.
# All members remain separate, editable sources. The first ID owns study progress.
MYSQL = [
    ('索引', '', ['16-2']),
    ('', '', ['16-5']),
    ('', '聚簇索引、非聚簇索引、回表与覆盖索引', ['16-6', '16-7']),
    ('', '最左前缀原则与联合索引案例', ['16-8', '16-18', '16-19']),
    ('', '', ['16-3']),
    ('SQL 优化', '', ['16-0']),
    ('', '', ['16-1']),
    ('事务与日志', 'ACID 四大特性及实现原理', ['16-13', '16-14']),
    ('', '事务隔离级别与三种并发读问题', ['16-4', '16-12']),
    ('', 'MVCC 的实现原理', ['16-23']),
    ('', '三大日志的区别与作用', ['16-15', '16-16']),
    ('数据库架构', '分库分表及水平、垂直拆分', ['16-9', '16-11']),
    ('', '', ['16-10']),
    ('', '', ['16-17']),
    ('其他高频问题', '', ['16-20']),
    ('', '', ['16-21']),
]

REDIS = [
    ('基础与数据结构', 'Redis 的业务场景及选型原因', ['18-5']),
    ('', 'Redis 数据类型及适用场景', ['18-1']),
    ('', '五种常见数据结构的底层实现', ['18-2']),
    ('线程模型与内存管理', 'Redis 为什么这么快？IO 多路复用原理', ['18-3', '18-4']),
    ('', 'Redis 6.0 为什么引入多线程？', ['18-20']),
    ('', '过期删除与内存淘汰策略', ['18-7', '18-18']),
    ('缓存实战', '缓存穿透、击穿与雪崩', ['18-9']),
    ('', '大 Key 与热 Key 的危害及解决方案', ['18-13']),
    ('', '缓存与数据库的双写一致性', ['18-10', '18-12', '18-17']),
    ('', 'Caffeine + Redis + MySQL 两级缓存一致性', ['18-11']),
    ('分布式锁', '分布式锁如何续期？看门狗机制', ['18-8']),
    ('持久化与高可用', 'RDB 和 AOF 持久化机制及优缺点', ['18-6']),
    ('', '主从复制原理', ['18-14']),
    ('', '哨兵机制与故障转移', ['18-15']),
    ('', 'Redis Cluster 数据分片原理', ['18-19']),
    ('', 'Redis 如何保证高可用与宕机容灾', ['18-0', '18-16']),
]


def split_logs(source):
    # Move the last list item to its own entry. A future change to this boundary
    # must fail the build rather than dropping text or guessing another split.
    title = re.sub(r'^\d+[.、]\s*', '', source['t'])
    logs, sep, isolation = title.partition('？')
    assert sep and 'MVCC' in isolation
    body = source['a']
    head, marker, tail = body.partition('<li>隔离性如何保证（MVCC）')
    assert marker and head.count('<li>') == 3 and '<li>' not in tail
    left = head + '</ol></aside>'
    right = '<aside class="color2"><ul>' + marker + tail.replace('</ol>', '</ul>', 1)
    def text(html):
        parser = Text()
        parser.feed(html)
        return ''.join(parser.v)
    assert text(body) == text(left) + text(right)
    return (dict(id=source['id'], t=logs + sep, h=logs + sep, a=left),
            dict(id='16-23', t=isolation, h=isolation, a=right))


def renumber(card, number):
    card['h'] = re.sub(r'^(<span[^>]*>)\d+([.、])', rf'\g<1>{number}\2', card['h'])
    assert plain(card['h']) == re.sub(r'^\d+', str(number), card['t'])
    card['t'] = plain(card['h'])


def organize_mysql(topic, practice):
    sources = {q['id']: q.copy() for q in topic['qs']}
    assert set(sources) == {f'16-{i}' for i in range(23)}
    sources['16-15'], sources['16-23'] = split_logs(sources['16-15'])
    # Keep the published answer and existing study records under their original key.
    tasks = {q['id']: q for q in practice['qs']}
    tasks['16-22'] = sources.pop('16-22')
    # Filtering and indexes, aggregation, window functions, transactions.
    order = ['15-2', '15-8', '15-3', '15-4', '15-0', '16-22', '15-1', '15-6', '15-5', '15-7']
    practice['qs'] = [tasks.pop(key) for key in order]
    assert not tasks, f'Unassigned SQL tasks: {list(tasks)}'
    for number, task in enumerate(practice['qs'], 1):
        renumber(task, number)
    topic['qs'] = group_cards(sources, MYSQL)
    assert not sources


def organize_redis(topic):
    sources = {q['id']: q.copy() for q in topic['qs']}
    assert set(sources) == {f'18-{i}' for i in range(21)}
    topic['qs'] = group_cards(sources, REDIS)
    assert not sources


def organize_topics(docs):
    organize_mysql(topic=docs[16], practice=docs[15])
    organize_redis(docs[18])
    # IDs survive cross-topic moves such as Java I/O (12-7) into JavaSE.
    sources = {q['id']: q.copy() for i in LAYOUTS for q in docs[i]['qs']}
    for i, layout in LAYOUTS.items():
        docs[i]['qs'] = group_cards(sources, layout)
    assert not sources, f'Unassigned questions: {list(sources)}'


def group_cards(sources, layout):
    cards = []
    for number, (section, label, ids) in enumerate(layout, 1):
        parts = [sources.pop(key) for key in ids]
        primary = parts[0]['id']
        if len(parts) > 1 or primary == '16-23':
            # Preserve every original prompt, only stripping its old auto-number.
            for p in parts:
                p['h'] = re.sub(r'^<span[^>]*>\d+[.、]</span>\s*', '', p['h'])
                assert plain(p['h']) == re.sub(r'^\d+[.、]\s*', '', p['t'])
                p['t'] = plain(p['h'])
            # Introduce the problem before the detailed comparison or follow-up.
            # The original primary key still owns the bookmark and progress.
            if primary in {'16-4', '16-9', '12-3'}:
                parts.reverse()
            card = dict(id=primary, t=f'{number}. {label}', parts=parts)
        else:
            card, = parts
            renumber(card, number)
            if label:
                card['toc'] = f'{number}. {label}'
        if section:
            card['section'] = section
        cards.append(card)
    return cards
