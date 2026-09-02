# BOOMER OFF 温州朔门古港店官网上线 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将已营业的温州朔门古港店加入官网数据，留下幂等迁移记录，并通过现有 `main` 分支发布链路上线腾讯云。

**Architecture:** Lovable 内嵌 PostgreSQL 是门店内容的生产数据源，React 官网按 `sort_order` 动态读取 `public.stores`。仓库新增同内容的幂等迁移用于审计，依赖锁文件同步后以干净安装、测试、lint、生产构建作为推送门槛，最后通过 GitHub Actions 发布并从公开域名回读。

**Tech Stack:** Vite 5、React 18、TypeScript、Lovable Cloud PostgreSQL、Supabase JS、GitHub Actions、Nginx/Tencent Cloud

---

## 文件结构

- Create: `supabase/migrations/20260902000000_add_wenzhou_shuomen_store.sql` — 可重复执行的温州门店数据迁移。
- Modify: `package-lock.json` — 与当前 `package.json` 同步，支持 `npm ci`。
- Modify: `docs/superpowers/plans/2026-09-02-wenzhou-store-release.md` — 执行中勾选已完成步骤。
- No change: `src/components/StoresSection.tsx` — 继续复用现有门店卡片和响应式布局。

### Task 1: 建立依赖与生产数据基线

**Files:**
- Read: `package.json`
- Read: `package-lock.json`
- Read: `supabase/migrations/`

- [ ] **Step 1: 记录仓库和线上门店基线**

Run:

```bash
git status --short --branch
git rev-parse HEAD
```

Expected: 本地仅包含本任务产生的计划/审查产物；Lovable 查询结果中只有现有两家上海门店。

- [ ] **Step 2: 证明当前锁文件不能干净安装**

Run:

```bash
npm ci --ignore-scripts
```

Expected before lock repair: FAIL with `package.json and package-lock.json are not in sync`.

### Task 2: 添加幂等门店迁移

**Files:**
- Create: `supabase/migrations/20260902000000_add_wenzhou_shuomen_store.sql`

- [ ] **Step 1: 写入最小迁移**

Create the file with exactly:

```sql
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.stores
    WHERE name = 'BOOMER OFF 温州朔门古港店'
  ) THEN
    UPDATE public.stores
    SET
      address = '温州市鹿城区朔门古港遗址公园望江路 WJ-8 号店铺',
      feature_tag = '浙江首店，古港里的中古杂货与文创手作体验空间',
      is_active = true,
      sort_order = 3
    WHERE name = 'BOOMER OFF 温州朔门古港店';
  ELSE
    INSERT INTO public.stores (name, address, feature_tag, is_active, sort_order)
    VALUES (
      'BOOMER OFF 温州朔门古港店',
      '温州市鹿城区朔门古港遗址公园望江路 WJ-8 号店铺',
      '浙江首店，古港里的中古杂货与文创手作体验空间',
      true,
      3
    );
  END IF;
END $$;
```

- [ ] **Step 2: 检查迁移只影响目标门店**

Run:

```bash
rg -n "BOOMER OFF 温州朔门古港店|WJ-8|sort_order = 3" supabase/migrations/20260902000000_add_wenzhou_shuomen_store.sql
git diff --check
```

Expected: 只出现目标门店字段；`git diff --check` exits 0.

- [ ] **Step 3: 提交迁移**

Run:

```bash
git add supabase/migrations/20260902000000_add_wenzhou_shuomen_store.sql
git commit -m "feat: add Wenzhou Shuomen store"
```

Expected: 新提交只包含迁移文件。

### Task 3: 修复可重复安装

**Files:**
- Modify: `package-lock.json`

- [ ] **Step 1: 仅同步锁文件**

Run:

```bash
npm install --package-lock-only --ignore-scripts
```

Expected: `package-lock.json` 更新，`package.json` 不变。

- [ ] **Step 2: 在独立临时目录验证干净安装**

Run:

```bash
VERIFY_DIR="$(mktemp -d)"
git archive HEAD | tar -x -C "$VERIFY_DIR"
cp package-lock.json "$VERIFY_DIR/package-lock.json"
npm ci --ignore-scripts --prefix "$VERIFY_DIR"
```

Expected: exit 0，不再出现锁文件不同步错误。

- [ ] **Step 3: 提交锁文件**

Run:

```bash
git add package-lock.json
git commit -m "build: synchronize npm lockfile"
```

Expected: 新提交只包含 `package-lock.json`。

### Task 4: 写入并回读 Lovable 生产数据

**Files:**
- Read: `supabase/migrations/20260902000000_add_wenzhou_shuomen_store.sql`

- [ ] **Step 1: 执行迁移 SQL**

Use the Lovable project `320a58cf-617f-4589-b428-ceeda8313da4` database query tool with the complete SQL from Task 2.

Expected: query completes without error.

- [ ] **Step 2: 回读目标记录与重复计数**

Execute:

```sql
SELECT name, address, feature_tag, is_active, sort_order
FROM public.stores
WHERE name = 'BOOMER OFF 温州朔门古港店';

SELECT COUNT(*) AS matching_rows
FROM public.stores
WHERE name = 'BOOMER OFF 温州朔门古港店';
```

Expected: exactly 1 row; fields match the approved specification; `matching_rows = 1`.

### Task 5: 完整本地验证

**Files:**
- Verify: all tracked project files

- [ ] **Step 1: 在独立临时目录运行质量门槛**

Run after committing migration and lockfile:

```bash
VERIFY_DIR="$(mktemp -d)"
git archive HEAD | tar -x -C "$VERIFY_DIR"
npm ci --prefix "$VERIFY_DIR"
npm test --prefix "$VERIFY_DIR"
npm run lint --prefix "$VERIFY_DIR"
npm run build --prefix "$VERIFY_DIR"
test -f "$VERIFY_DIR/dist/index.html"
```

Expected: install, tests, lint, and build exit 0; `dist/index.html` exists. If an existing lint failure remains, record its exact file/line and do not claim lint passed.

- [ ] **Step 2: 确认发布提交范围**

Run:

```bash
git status --short --branch
git log --oneline origin/main..HEAD
git diff --stat origin/main...HEAD
```

Expected: tracked changes only include approved design/plan, migration, and lockfile; `.playwright-cli/` and `output/` remain untracked and are not staged.

### Task 6: 推送并验证腾讯云公开路径

**Files:**
- Deploy: `.github/workflows/deploy.yml`

- [ ] **Step 1: 推送目标提交**

Run:

```bash
git push origin main
```

Expected: remote `main` advances to the verified local HEAD and triggers `Deploy to Server`.

- [ ] **Step 2: 检查公开 HTTP 与门店 DOM**

Run:

```bash
curl -sSIL --max-time 20 https://www.boomeroff.com/
```

Then use Playwright at 1440×1000 and 390×844 to reload `https://www.boomeroff.com/`, snapshot the page, and inspect console warnings.

Expected:

- HTTP 200 from Nginx.
- 门店区依次包含中信泰富店、728space 店、温州朔门古港店。
- 温州名称、地址和特色文案完整可见，没有横向溢出。
- No new browser console errors or warnings.

- [ ] **Step 3: 最终生产数据回读**

Execute in Lovable:

```sql
SELECT name, address, feature_tag, is_active, sort_order
FROM public.stores
ORDER BY sort_order, created_at;
```

Expected: 3 active stores in the approved order, with exactly one Wenzhou record.
