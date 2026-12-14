 const $ = (id) => document.getElementById(id),
        fmt = (v, d = 2) =>
          Number(v).toLocaleString("en-US", { maximumFractionDigits: d }),
        esc = (s) =>
          String(s).replace(
            /[&<>"']/g,
            (c) =>
              ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;",
              })[c],
          );
      let crops = [
          { id: 1, name: "Wheat", profit: null },
          { id: 2, name: "Corn", profit: null},
          { id: 3, name: "Tomatoes", profit: null },
        ],
        resources = [
          {
            id: 1,
            name: "Land",
            unit: "hectares",
            available: null,
            usage: ["", "", ""],
          },
          {
            id: 2,
            name: "Water",
            unit: " m³",
            available: null,
            usage: ["", "", ""],
          },
          {
            id: 3,
            name: "Labor",
            unit: "workdays",
            available: null,
            usage: ["","", ""],
          },
          {
            id: 4,
            name: "Budget",
            unit: " EGP",
            available: null,
            usage: ["", "", ""],
          },
        ],
        nextC = 4,
        nextR = 5,
        last = null,
        charts = {};
      function go(p) {
        document
          .querySelectorAll(".page")
          .forEach((x) => x.classList.toggle("active", x.id === p));
        document
          .querySelectorAll("[data-page]")
          .forEach((x) => x.classList.toggle("active", x.dataset.page === p));
        $("crumb").textContent = p[0].toUpperCase() + p.slice(1);
        if (p === "results" && last) showResults(last);
      }
      document
        .querySelectorAll("[data-page]")
        .forEach((b) => (b.onclick = () => go(b.dataset.page)));
      function renderCrops() {
        $("cropCount").textContent = crops.length + " CROPS";
        $("cropTable").innerHTML =
          `<thead><tr><th>Crop name</th><th>Profit / hectare (1,000 EGP)</th><th>Action</th></tr></thead><tbody>${crops.map((c) => `<tr><td><input class="inline" value="${esc(c.name)}" data-c="${c.id}" data-f="name"></td><td><input class="inline" type="number" min="0" step="any" value="${c.profit}" data-c="${c.id}" data-f="profit"></td><td><button class="btn small danger" data-delc="${c.id}">Delete</button></td></tr>`).join("")}</tbody>`;
        $("cropTable")
          .querySelectorAll("input")
          .forEach(
            (i) =>
              (i.onchange = () => {
                let c = crops.find((x) => x.id == i.dataset.c);
                if (i.dataset.f === "name")
                  c.name = i.value.trim() || "Unnamed crop";
                else c.profit = Number(i.value);
                invalidate();
              }),
          );
        $("cropTable")
          .querySelectorAll("[data-delc]")
          .forEach(
            (b) =>
              (b.onclick = () => {
                if (crops.length < 2)
                  return alert("At least one crop is required.");
                let idx = crops.findIndex((c) => c.id == b.dataset.delc);
                crops.splice(idx, 1);
                resources.forEach((r) => r.usage.splice(idx, 1));
                invalidate();
              }),
          );
      }
      function renderResources() {
        $("resourceCount").textContent = resources.length + " RESOURCES";
        $("resourceEditor").innerHTML = resources
          .map(
            (r) =>
              `<div class="resource"><div class="field"><label>RESOURCE NAME</label><input value="${esc(r.name)}" data-r="${r.id}" data-f="name"></div><div class="field"><label>UNIT</label><input value="${esc(r.unit)}" data-r="${r.id}" data-f="unit"></div><div class="field"><label>AVAILABLE</label><input type="number" min="0" step="any" value="${r.available}" data-r="${r.id}" data-f="available"></div><button class="btn small danger" data-delr="${r.id}">✕</button><div style="grid-column:1/-1;border-top:1px solid var(--line);padding-top:10px"><div class="desc">Consumption per hectare</div><div class="fieldgrid">${crops.map((c, i) => `<div class="field"><label>${esc(c.name)}</label><input type="number" min="0" step="any" value="${r.usage[i] ?? 0}" data-r="${r.id}" data-f="usage" data-i="${i}"></div>`).join("")}</div></div></div>`,
          )
          .join("");
        $("resourceEditor")
          .querySelectorAll("input")
          .forEach(
            (i) =>
              (i.onchange = () => {
                let r = resources.find((x) => x.id == i.dataset.r);
                if (i.dataset.f === "usage")
                  r.usage[+i.dataset.i] = Number(i.value);
                else if (i.dataset.f === "name")
                  r.name = i.value.trim() || "Resource";
                else if (i.dataset.f === "unit") r.unit = i.value;
                else r.available = Number(i.value);
                invalidate();
              }),
          );
        $("resourceEditor")
          .querySelectorAll("[data-delr]")
          .forEach(
            (b) =>
              (b.onclick = () => {
                if (resources.length < 2)
                  return alert("At least one constraint is required.");
                resources = resources.filter((r) => r.id != b.dataset.delr);
                invalidate();
              }),
          );
      }
      function invalidate() {
        last = null;
        renderCrops();
        renderResources();
        stats();
        $("message").className = "notice";
        $("message").textContent = "Inputs changed. Run the solver again.";
        if ($("results").classList.contains("active"))
          $("result").innerHTML =
            '<div class="card empty"><b>Model changed</b>Run the solver to calculate new results.</div>';
      }
      function stats() {
        $("statCrops").textContent = crops.length;
        $("statResources").textContent = resources.length;
        $("statProfit").textContent =
          last?.status === "optimal" ? fmt(last.profit) + "k" : "—";
        $("statLand").textContent =
          last?.status === "optimal"
            ? fmt(last.x.reduce((a, b) => a + b, 0)) + " ha"
            : "—";
      }
      $("addCrop").onclick = () => {
        crops.push({ id: nextC++, name: "New crop", profit: 100 });
        resources.forEach((r) => r.usage.push(0));
        invalidate();
      };
      $("addResource").onclick = () => {
        resources.push({
          id: nextR++,
          name: "New resource",
          unit: "units",
          available: 100,
          usage: crops.map(() => 1),
        });
        invalidate();
      };
      function validate() {
        if (!crops.length || !resources.length)
          throw Error("Add at least one crop and one resource.");
        for (let c of crops)
          if (!c.name.trim() || !Number.isFinite(c.profit))
            throw Error("Check crop names and profit values.");
        for (let r of resources) {
          if (
            !r.name.trim() ||
            !Number.isFinite(r.available) ||
            r.available < 0
          )
            throw Error(
              "Resource availability must be a valid non-negative number.",
            );
          for (let v of r.usage)
            if (!Number.isFinite(v) || v < 0)
              throw Error("Resource consumption must be non-negative.");
        }
      }
      function simplex(c, A, b) {
        const n = c.length,
          m = b.length,
          e = 1e-9,
          limit = 1000;
        if (b.some((v) => v < 0))
          throw Error("This Simplex version requires non-negative RHS values.");
        let T = A.map((r, i) => [
          ...r,
          ...Array.from({ length: m }, (_, j) => (i === j ? 1 : 0)),
          b[i],
        ]);
        T.push([...c.map((v) => -v), ...Array(m).fill(0), 0]);
        let basis = Array.from({ length: m }, (_, i) => n + i),
          names = [
            ...crops.map((x) => x.name),
            ...resources.map((r, i) => "S" + (i + 1)),
          ],
          history = [];
        const snap = (iter, enter = null, leave = null, pivot = null) =>
          history.push({
            iter,
            T: T.map((r) => r.slice()),
            basis: basis.slice(),
            enter,
            leave,
            pivot,
          });
        snap(0);
        for (let iter = 1; iter <= limit; iter++) {
          let col = -1,
            min = -e;
          for (let j = 0; j < n + m; j++)
            if (T[m][j] < min) {
              min = T[m][j];
              col = j;
            }
          if (col < 0) {
            let x = Array(n).fill(0);
            basis.forEach((v, i) => {
              if (v < n) x[v] = T[i][n + m];
            });
            return {
              status: "optimal",
              x,
              profit: c.reduce((s, v, i) => s + v * x[i], 0),
              slacks: resources.map((r, i) => T[i][n + m]),
              history,
              iterations: iter - 1,
              A,
              b,
            };
          }
          let row = -1,
            ratio = Infinity;
          for (let i = 0; i < m; i++)
            if (T[i][col] > e) {
              let q = T[i][n + m] / T[i][col];
              if (q < ratio - e) {
                ratio = q;
                row = i;
              }
            }
          if (row < 0)
            return { status: "unbounded", history, iterations: iter - 1 };
          let pivot = T[row][col],
            leave = names[basis[row]],
            enter = names[col];
          for (let j = 0; j <= n + m; j++) T[row][j] /= pivot;
          for (let i = 0; i <= m; i++)
            if (i !== row) {
              let f = T[i][col];
              if (Math.abs(f) > e)
                for (let j = 0; j <= n + m; j++) T[i][j] -= f * T[row][j];
            }
          basis[row] = col;
          snap(iter, enter, leave, pivot);
        }
        return { status: "limit", history, iterations: limit };
      }
      function solve() {
        try {
          validate();
          last = simplex(
            crops.map((c) => c.profit),
            resources.map((r) => r.usage.slice()),
            resources.map((r) => r.available),
          );
          stats();
          renderDashboard();
          showResults(last);
          $("message").className =
            last.status === "optimal" ? "notice good" : "notice bad";
          $("message").textContent =
            last.status === "optimal"
              ? `Optimal solution found in ${last.iterations} pivot iteration(s).`
              : "No finite optimal solution. Review resource constraints.";
          go("results");
        } catch (e) {
          $("message").className = "notice bad";
          $("message").textContent = e.message;
          alert(e.message);
        }
      }
      $("solveDash").onclick = solve;
      $("solveResults").onclick = solve;
      function chart(id, type, labels, datasets) {
        if (!window.Chart) return;
        if (charts[id]) charts[id].destroy();
        charts[id] = new Chart($(id), {
          type,
          data: { labels, datasets },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: "bottom",
                labels: {
                  usePointStyle: true,
                  boxWidth: 8,
                  font: { size: 10 },
                },
              },
            },
          },
        });
      }
      function renderDashboard() {
        if (!last || last.status !== "optimal") return;
        $("plan").innerHTML =
          `<div class="tablewrap"><table><thead><tr><th>Crop</th><th>Area (ha)</th><th>Profit (k EGP)</th></tr></thead><tbody>${crops.map((c, i) => `<tr><td><b>${esc(c.name)}</b></td><td>${fmt(last.x[i])}</td><td>${fmt(c.profit * last.x[i])}</td></tr>`).join("")}</tbody></table></div>`;
        chart(
          "dashChart",
          "doughnut",
          crops.map((c) => c.name),
          [
            {
              data: crops.map((c, i) => c.profit * last.x[i]),
              backgroundColor: [
                "#176b45",
                "#55a879",
                "#9ac9a8",
                "#d6e9d9",
                "#b4cbb9",
              ],
            },
          ],
        );
      }
      function showResults(s) {
        if (s.status !== "optimal") {
          $("result").innerHTML =
            '<div class="card empty"><b>No optimal solution</b>The model is unbounded or the iteration limit was reached.</div>';
          return;
        }
        let used = resources.map((r, i) =>
            s.A[i].reduce((sum, a, j) => sum + a * s.x[j], 0),
          ),
          n = crops.length,
          m = resources.length;
        $("result").innerHTML =
          `<div class="hero"><div><small>MAXIMUM PROFIT · THOUSAND EGP</small><div class="profit">${fmt(s.profit)}k EGP</div><small>Equivalent to ${fmt(s.profit * 1000, 0)} EGP</small></div><div class="tag">✓ Optimal · ${s.iterations} pivots</div></div><div class="grid two"><div class="card"><h3 class="sectiontitle">Optimal crop allocation</h3><p class="desc">Recommended cultivated area.</p><div class="tablewrap"><table><thead><tr><th>Crop</th><th>Area (ha)</th><th>Profit (k EGP)</th></tr></thead><tbody>${crops.map((c, i) => `<tr><td><b>${esc(c.name)}</b></td><td>${fmt(s.x[i])}</td><td>${fmt(s.x[i] * c.profit)}</td></tr>`).join("")}<tr><td><b>Total</b></td><td><b>${fmt(s.x.reduce((a, b) => a + b, 0))}</b></td><td><b>${fmt(s.profit)}</b></td></tr></tbody></table></div></div><div class="card"><h3 class="sectiontitle">Resource utilization</h3><p class="desc">Used, available, and remaining capacity.</p><div class="tablewrap"><table><thead><tr><th>Resource</th><th>Used</th><th>Available</th><th>Slack</th></tr></thead><tbody>${resources.map((r, i) => `<tr><td><b>${esc(r.name)}</b></td><td>${fmt(used[i])}</td><td>${fmt(s.b[i])}</td><td>${fmt(Math.max(0, s.b[i] - used[i]))}</td></tr>`).join("")}</tbody></table></div></div></div><div class="grid two" style="margin-top:16px"><div class="card"><h3 class="sectiontitle">Profit contribution</h3><p class="desc">Profit share by crop.</p><div class="chart"><canvas id="profitChart"></canvas></div></div><div class="card"><h3 class="sectiontitle">Resource usage</h3><p class="desc">Used versus remaining capacity.</p><div class="chart"><canvas id="resourceChart"></canvas></div></div></div><div class="card" style="margin-top:16px"><h3 class="sectiontitle">Simplex iteration history</h3><p class="desc">Tableau snapshots from the JavaScript Simplex solver. Pivot elements are highlighted.</p><div id="history"></div></div><div class="actions" style="margin-top:14px"><button class="btn" id="csv">↓ Export results CSV</button><button class="btn" id="json">↓ Save model JSON</button></div>`;
        chart(
          "profitChart",
          "doughnut",
          crops.map((c) => c.name),
          [
            {
              data: crops.map((c, i) => c.profit * s.x[i]),
              backgroundColor: [
                "#176b45",
                "#55a879",
                "#9ac9a8",
                "#d6e9d9",
                "#b4cbb9",
              ],
            },
          ],
        );
        chart(
          "resourceChart",
          "bar",
          resources.map((r) => r.name),
          [
            { label: "Used", data: used, backgroundColor: "#21865a" },
            {
              label: "Remaining",
              data: s.b.map((v, i) => Math.max(0, v - used[i])),
              backgroundColor: "#d8e8dc",
            },
          ],
        );
        $("resourceChart")
          .parentElement.querySelector("canvas")
          .getContext("2d");
        $("history").innerHTML = s.history
          .map(
            (h) =>
              `<details class="tableau" ${h.iter === s.iterations ? "open" : ""}><summary>Iteration ${h.iter}${h.enter ? ` · Entering: ${esc(h.enter)} · Leaving: ${esc(h.leave)} · Pivot: ${fmt(h.pivot, 4)}` : " · Initial tableau"}</summary><div class="tablewrap"><table><thead><tr><th>Basis</th>${[...h.T[0].slice(0, n + m).map((_, j) => (j < n ? crops[j].name : "S" + (j - n + 1))), "RHS"].map((x) => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${h.T.slice(
                0,
                -1,
              )
                .map(
                  (row, i) =>
                    `<tr><td><b>${esc(h.basis[i] < n ? crops[h.basis[i]].name : "S" + (h.basis[i] - n + 1))}</b></td>${row.map((v) => `<td>${fmt(v, 4)}</td>`).join("")}</tr>`,
                )
                .join(
                  "",
                )}<tr><td><b>Zj-Cj</b></td>${h.T[m].map((v) => `<td>${fmt(v, 4)}</td>`).join("")}</tr></tbody></table></div></details>`,
          )
          .join("");
        $("csv").onclick = () => {
          let rows = [
            ["Crop", "Area (hectares)", "Profit (1000 EGP)"],
            ...crops.map((c, i) => [c.name, s.x[i], c.profit * s.x[i]]),
            [],
            ["Resource", "Used", "Available", "Remaining"],
            ...resources.map((r, i) => [
              r.name,
              used[i],
              s.b[i],
              s.b[i] - used[i],
            ]),
            [],
            ["Maximum profit (1000 EGP)", s.profit],
          ];
          download(
            rows
              .map((r) =>
                r
                  .map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"')
                  .join(","),
              )
              .join("\n"),
            "agrioptimize-results.csv",
            "text/csv",
          );
        };
        $("json").onclick = () =>
          download(
            JSON.stringify({ crops, resources }, null, 2),
            "agrioptimize-model.json",
            "application/json",
          );
      }
      function download(data, name, type) {
        let a = document.createElement("a"),
          u = URL.createObjectURL(new Blob([data], { type }));
        a.href = u;
        a.download = name;
        a.click();
        URL.revokeObjectURL(u);
      }
      $("reset").onclick = () => {
        if (!confirm("Reset the model to the original sample data?")) return;
        crops = [
          { id: 1, name: "Wheat", profit: 300 },
          { id: 2, name: "Corn", profit: 500 },
          { id: 3, name: "Tomatoes", profit: 800 },
        ];
        resources = [
          {
            id: 1,
            name: "Land",
            unit: "hectares",
            available: 100,
            usage: [1, 1, 1],
          },
          {
            id: 2,
            name: "Water",
            unit: "1,000 m³",
            available: 300,
            usage: [2, 4, 3],
          },
          {
            id: 3,
            name: "Labor",
            unit: "10 workdays",
            available: 240,
            usage: [1, 2, 4],
          },
          {
            id: 4,
            name: "Budget",
            unit: "1,000 EGP",
            available: 6000,
            usage: [30, 50, 80],
          },
        ];
        nextC = 4;
        nextR = 5;
        invalidate();
        go("dashboard");
      };
      renderCrops();
      renderResources();
      stats();