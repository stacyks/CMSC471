// ===== Visualization 1: an interactive circular sleep-cycle model =====
const margin = {top: 50, right: 35, bottom: 45, left: 35};
const width = 800 - margin.left - margin.right;
const height = 590 - margin.top - margin.bottom;

const stageOrder = ["Awake", "Stage 1", "Stage 2", "Stage 3", "REM"];
const stageColors = {
    "Awake": "#f2d77a",
    "Stage 1": "#9ba9d8",
    "Stage 2": "#5277b9",
    "Stage 3": "#172f68",
    "REM": "#63a9a6"
};
const stageDescriptions = {
    "Awake": "The awake stage is when you are in neither REM or non-REM sleep. Throughout the night, this stage may be skipped over.",
    "Stage 1": "Stage 1 is the transition between wakefulness and sleep. It is the lightest stage of non-REM sleep.",
    "Stage 2": "When you reach Stage 2, you are in a light, non-REM sleep. You cycle through Stage 2 multiple times a night, and each round usually lasts longer than the one before.",
    "Stage 3": "Stage 3 is called deep sleep or slow-wave sleep, based on a particular pattern that appears in measurements of brain activity. You usually spend more time in this stage early in the night.",
    "REM": "During REM sleep, your eyes twitch and your brain is active. Brain activity is similar to waking hours, and dreaming usually happens during this stage. Your muscles normally become limp to help prevent you from acting out your dreams."
};

// One illustrative cycle. Stage 2 is revisited after deep sleep, but Stage 3
// appears only once as a distinct entity in the circular diagram.
const cycleStages = ["Awake", "Stage 1", "Stage 2", "Stage 3", "REM"];
let selectedStage = "Stage 1";

function init() {
    drawCircularCycle();
    showStageInfo("Stage 1");
}

function showStageInfo(stage) {
    selectedStage = stage;
    d3.select("#stageTitle").text(stage);
    d3.select("#stageDescription").text(stageDescriptions[stage]);
    d3.selectAll(".cycle-node").classed("selected", d => d === stage);
}

function drawCircularCycle() {
    const size = Math.min(width, height);
    const radius = Math.min(size * 0.36, 205);
    const centerX = width / 2;
    const centerY = height / 2;
    const svg = d3.select("#vis").append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("height", height);
    const g = svg.append("g").attr("transform", `translate(${centerX},${centerY})`);

    // Arrow marker for the clockwise progression.
    svg.append("defs").append("marker")
    .attr("id", "cycle-arrow")
    .attr("viewBox", "0 -5 10 10")
    .attr("refX", 8)
    .attr("refY", 0)
    .attr("markerWidth", 8)
    .attr("markerHeight", 8)
    .attr("orient", "auto")
    .attr("markerUnits", "userSpaceOnUse")
    .append("path")
    .attr("d", "M0,-5L10,0L0,5")
    .attr("fill", "#aab3c2");

    const angles = [-Math.PI / 2, -Math.PI / 2 + 2 * Math.PI / 5,
        -Math.PI / 2 + 4 * Math.PI / 5, -Math.PI / 2 + 6 * Math.PI / 5,
        -Math.PI / 2 + 8 * Math.PI / 5];
    const nodes = cycleStages.map((stage, i) => ({stage, angle: angles[i],
        x: Math.cos(angles[i]) * radius, y: Math.sin(angles[i]) * radius}));

    // The path revisits the single Stage 2 node after Stage 3.
    const route = [0, 1, 2, 3, 2, 4, 0];
    for (let i = 0; i < route.length - 1; i++) {
        const a = nodes[route[i]], b = nodes[route[i + 1]];
        let path;
        
        if (route[i] === route[i + 1]) continue;
        
        // Calculate the direction of the path
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Stop the arrow before reaching the destination node
        const endX = b.x - (dx / distance) * 43;
        const endY = b.y - (dy / distance) * 43;
        
        if (i === 3) {
            path = `M${a.x},${a.y} Q${centerX * -0.06},${centerY * 0.1} ${endX},${endY}`;
        } else {
            const midX = (a.x + endX) / 2;
            const midY = (a.y + endY) / 2;
            const pull = i === 5 ? 0.72 : 1.12;
            path = `M${a.x},${a.y} Q${midX * pull},${midY * pull} ${endX},${endY}`;
        }
        
        g.append("path")
            .attr("class", "cycle-arrow-path")
            .attr("d", path)
            .attr("marker-end", "url(#cycle-arrow)");
    }

    // A small center label reinforces that the diagram represents a repeating cycle.
    g.append("circle").attr("r", 68).attr("class", "cycle-center");
    g.append("text").attr("class", "cycle-center-title").attr("text-anchor", "middle")
        .attr("y", -5).text("Sleep");
    g.append("text").attr("class", "cycle-center-title").attr("text-anchor", "middle")
        .attr("y", 19).text("cycle");

    const node = g.selectAll(".cycle-node-group").data(nodes).enter()
        .append("g").attr("class", "cycle-node-group")
        .attr("transform", d => `translate(${d.x},${d.y})`)
        .on("click", (event, d) => showStageInfo(d.stage));
    node.append("circle").attr("class", "cycle-node").attr("r", 37)
        .attr("fill", d => stageColors[d.stage])
        .classed("selected", d => d.stage === selectedStage);
    node.append("text").attr("class", "cycle-node-label")
        .attr("text-anchor", "middle").attr("dy", 5)
        .text(d => d.stage === "Awake" ? "Awake" : d.stage);
    node.append("title").text(d => `${d.stage}: click for details`);
}

window.addEventListener("load", init);

// ===== Visualization 2: full-night spiral built from subject III002 =====
function drawSleepSpiral(config) {
    const spiralWidth = 880, spiralHeight = 570;
    const centerX = spiralWidth / 2, centerY = spiralHeight / 2 + 8;
    const baseRadius = 58, turnSpacing = 37;
    const svg = d3.select("#" + config.visId).append("svg")
        .attr("viewBox", `0 0 ${spiralWidth} ${spiralHeight}`)
        .attr("width", "100%").attr("height", spiralHeight);

    d3.tsv(config.dataPath).then(rows => {
        const nameMap = {W:"Awake", N1:"Stage 1", N2:"Stage 2", N3:"Stage 3", R:"REM"};
        const data = rows.map(d => ({time:+d.onset, duration:+d.duration,
            stage:nameMap[d.trial_type.replace("Sleep stage ", "").trim()] || "Unknown"}))
            .sort((a,b) => a.time-b.time);
        const runs = buildRuns(data);
        const endTime = d3.max(data, d => d.time + d.duration);
        const sleepStart = (runs.find(d => d.stage !== "Awake" && d.stage !== "Unknown") || runs[0]).start;

        // Group brief REM interruptions into one REM period. A new cycle begins
        // at the start of each separated REM period; the final turn may be partial.
        const remRuns = runs.filter(d => d.stage === "REM");
        const remPeriods = [];
        remRuns.forEach(r => {
            const last = remPeriods[remPeriods.length-1];
            if (last && r.start - last.end <= 30 * 60) last.end = r.end;
            else remPeriods.push({start:r.start, end:r.end});
        });
        const boundaries = [sleepStart, ...remPeriods.map(d => d.end).filter(t => t > sleepStart + 60), endTime];
        const uniqueBoundaries = boundaries.filter((v,i,a) => i===0 || v-a[i-1] > 60);
        const cycles = [];
        for (let i=0; i<uniqueBoundaries.length-1; i++) {
            if (uniqueBoundaries[i+1] - uniqueBoundaries[i] > 60)
                cycles.push({start:uniqueBoundaries[i], end:uniqueBoundaries[i+1]});
        }

        const pointFor = (time, cycleIndex, cycle) => {
            const duration = cycle.end - cycle.start;
            // Full cycles use one full revolution; the final, incomplete cycle
            // is shown proportionally against a 90-minute reference turn.
            const isLast = cycleIndex === cycles.length-1;
            const fraction = isLast ? Math.min(1, (time-cycle.start)/(90*60)) :
                Math.max(0, Math.min(1, (time-cycle.start)/duration));
            const theta = -Math.PI/2 + fraction * 2*Math.PI;
            const radial = baseRadius + (cycleIndex + fraction) * turnSpacing;
            return [centerX + Math.cos(theta)*radial, centerY + Math.sin(theta)*radial];
        };

        // Faint spiral guide rings and cycle labels.
        const guide = d3.range(0, cycles.length+1).map(i => {
            const r = baseRadius + i*turnSpacing;
            return d3.range(0, 361, 3).map(deg => [centerX+Math.cos((deg-90)*Math.PI/180)*r,
                centerY+Math.sin((deg-90)*Math.PI/180)*r]);
        });
        svg.append("g").selectAll("path").data(guide).enter().append("path")
            .attr("d", d3.line()).attr("fill", "none").attr("stroke", "#e8ebf0")
            .attr("stroke-width", 1);

        cycles.forEach((cycle, i) => {
            const mins = Math.round((cycle.end-cycle.start)/60);
            const isPartial = i === cycles.length-1 && mins < 60;
            const labelAngle = -Math.PI/2 + (isPartial ? Math.min(1, mins/90)*2*Math.PI : 2*Math.PI) - 0.05;
            const labelR = baseRadius + (i+0.95)*turnSpacing;
            svg.append("text").attr("class", "spiral-cycle-label")
                .attr("x", centerX+Math.cos(labelAngle)*labelR)
                .attr("y", centerY+Math.sin(labelAngle)*labelR-8)
                .attr("text-anchor", "middle")
                .text(`C${i+1} · ${mins} min${isPartial ? "*" : ""}`);
        });

        // Draw each scored stage run as a colored section of the spiral.
        const coloredRuns = [];
        runs.forEach(run => {
            cycles.forEach((cycle, i) => {
                const start = Math.max(run.start, cycle.start);
                const end = Math.min(run.end, cycle.end);
                if (end <= start || run.stage === "Unknown") return;
                const samples = d3.range(0, 9).map(k => start+(end-start)*k/8);
                coloredRuns.push({stage:run.stage, points:samples.map(t => pointFor(t, i, cycle)),
                    start, end, cycle:i+1});
            });
        });
        const line = d3.line().curve(d3.curveLinear);
        svg.append("g").selectAll("path").data(coloredRuns).enter().append("path")
            .attr("class", "spiral-stage")
            .attr("d", d => line(d.points))
            .attr("stroke", d => stageColors[d.stage] || "#ccc")
            .on("mouseover", function(event,d) {
                d3.select(this).attr("stroke-width", 10);
                d3.select("#tooltip").style("display","block")
                    .html(`<strong>${d.stage}</strong><br/>Cycle ${d.cycle}<br/>${Math.round((d.end-d.start)/60)} min`)
                    .style("left",(event.pageX+14)+"px").style("top",(event.pageY-18)+"px");
            }).on("mousemove", event => d3.select("#tooltip")
                .style("left",(event.pageX+14)+"px").style("top",(event.pageY-18)+"px"))
            .on("mouseout", function() {
                d3.select(this).attr("stroke-width", 7);
                d3.select("#tooltip").style("display","none");
            });

        // Center note and compact legend.
        svg.append("text").attr("x",centerX).attr("y",centerY-5)
            .attr("text-anchor","middle").attr("class","spiral-center")
            .text("III002");
        svg.append("text").attr("x",centerX).attr("y",centerY+17)
            .attr("text-anchor","middle").attr("class","spiral-center-sub")
            .text("sleep timeline");
        drawHypLegend(svg.append("g").attr("transform",`translate(28, ${spiralHeight-20})`));
        fillHypStats(config.statsId, data);
        d3.select("#"+config.statsId).append("div").attr("class","stat")
            .html(`<span class="stat-val">${cycles.length}</span><span class="stat-lbl">cycles / partial cycles</span>`);
    }).catch(err => {
        d3.select("#"+config.statsId).text("Couldn't load the III002 sleep-event data. Run this project from a local web server.");
        console.error("[sleep spiral]", err);
    });
}

// Shared size for every hypnogram (a whole night, few rows: wide and short).
const hypMargin = {top: 50, right: 30, bottom: 55, left: 90};
const hypWidth = 880 - hypMargin.left - hypMargin.right;
const hypHeight = 340 - hypMargin.top - hypMargin.bottom;

// Colors and stage order are reused from the single-cycle chart above
// (stageColors, stageOrder). The hypnogram y-axis happens to want the same
// top-to-bottom order, so there is nothing new to define here.

// The TSV labels each epoch as "Sleep stage W", "Sleep stage N1", etc.
// We key off that text, not the numeric code (which differs between groups).
const hypNameFromTrial = {
    "W":  "Awake",
    "N1": "Stage 1",
    "N2": "Stage 2",
    "N3": "Stage 3",
    "R":  "REM",
    "U":  "Unknown"
};

// Draw one full-night hypnogram.
// config = { visId, statsId, dataPath }
function drawHypnogram(config) {
    // Create this panel's own SVG, using the shared margin convention.
    const svg = d3.select("#" + config.visId)
        .append("svg")
        .attr("width", hypWidth + hypMargin.left + hypMargin.right)
        .attr("height", hypHeight + hypMargin.top + hypMargin.bottom)
        .append("g")
        .attr("transform", `translate(${hypMargin.left}, ${hypMargin.top})`);

    d3.tsv(config.dataPath).then(function (rows) {
        // Turn each row into one epoch; key off the stage text, not the number.
        const data = rows.map(function (d) {
            const code = d.trial_type.replace("Sleep stage ", "").trim();
            return {time: +d.onset, duration: +d.duration, stage: hypNameFromTrial[code] || "Unknown"};
        }).sort((a, b) => a.time - b.time);

        const runs = buildRuns(data);
        const totalSeconds = data.length
            ? data[data.length - 1].time + data[data.length - 1].duration
            : 0;

        // Build this panel's scales once, then share them with the drawers.
        const xScale = d3.scaleLinear()
            .domain([0, totalSeconds])
            .range([0, hypWidth]);
        const yScale = d3.scalePoint()
            .domain(stageOrder)
            .range([0, hypHeight])
            .padding(0.5);

        drawHypAxes(svg, xScale, yScale, totalSeconds);
        drawHypMarks(svg, runs, xScale, yScale);
        drawHypLegend(svg);
        fillHypStats(config.statsId, data);
    }).catch(function (err) {
        d3.select("#" + config.statsId).html(
            "Couldn't load " + config.dataPath + ". Serve the project over http " +
            "(run 'python3 -m http.server' and open http://localhost:8000/) " +
            "instead of opening the file directly."
        );
        console.error("[hypnogram]", config.dataPath, err);
    });
}

// Merge consecutive epochs of the same stage into bands (for drawing)
function buildRuns(data) {
    const out = [];
    data.forEach(function (d) {
        const last = out[out.length - 1];
        if (last && last.stage === d.stage) {
            last.end = d.time + d.duration;
        } else {
            out.push({start: d.time, end: d.time + d.duration, stage: d.stage});
        }
    });
    return out;
}

// Draw x and y axes for one hypnogram (scales built by the caller)
function drawHypAxes(svg, xScale, yScale, totalSeconds) {
    // One tick per hour, labelled in hours
    const xAxis = d3.axisBottom(xScale)
        .tickValues(d3.range(0, totalSeconds + 1, 3600))
        .tickFormat(d => (d / 3600) + "h");

    svg.append("g")
        .attr("class", "axis x-axis")
        .attr("transform", `translate(0, ${hypHeight})`)
        .call(xAxis);

    svg.append("g")
        .attr("class", "axis y-axis")
        .call(d3.axisLeft(yScale));

    // Add axis labels
    svg.append("text")
        .attr("x", hypWidth / 2)
        .attr("y", hypHeight + hypMargin.bottom - 12)
        .attr("text-anchor", "middle")
        .text("Time across the night (hours)")
        .attr("class", "axis-label");

    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -hypHeight / 2)
        .attr("y", -hypMargin.left + 22)
        .attr("text-anchor", "middle")
        .text("Sleep stage")
        .attr("class", "axis-label");
}

// Draws the REM bands, the stepped line, and the hover targets
function drawHypMarks(svg, runs, xScale, yScale) {
    // Soft highlight behind each REM period (shows REM growing toward morning)
    svg.selectAll(".rem-band")
        .data(runs.filter(d => d.stage === "REM"))
        .enter()
        .append("rect")
        .attr("class", "rem-band")
        .attr("x", d => xScale(d.start))
        .attr("y", 0)
        .attr("width", d => Math.max(1, xScale(d.end) - xScale(d.start)))
        .attr("height", hypHeight);

    // Thin connector line that gives the continuous stepped shape
    const stepPoints = [];
    runs.forEach(function (d) {
        stepPoints.push([xScale(d.start), yScale(d.stage)]);
        stepPoints.push([xScale(d.end),   yScale(d.stage)]);
    });

    svg.append("path")
        .attr("class", "hypno-connector")
        .attr("d", d3.line()(stepPoints));

    // One colored horizontal band per stage run
    svg.selectAll(".hypno-seg")
        .data(runs)
        .enter()
        .append("line")
        .attr("class", "hypno-seg")
        .attr("x1", d => xScale(d.start))
        .attr("x2", d => xScale(d.end))
        .attr("y1", d => yScale(d.stage))
        .attr("y2", d => yScale(d.stage))
        .style("stroke", d => stageColors[d.stage] || "#cccccc");

    // Transparent, full-height rectangles make each run easy to hover
    svg.selectAll(".hypno-hit")
        .data(runs)
        .enter()
        .append("rect")
        .attr("class", "hypno-hit")
        .attr("x", d => xScale(d.start))
        .attr("y", 0)
        .attr("width", d => Math.max(2, xScale(d.end) - xScale(d.start)))
        .attr("height", hypHeight)
        .on("mouseover", function (event, d) {
            // Show a tooltip when the user hovers over a band
            d3.select("#tooltip")
                .style("display", "block")
                .html(`<strong>${d.stage}</strong><br/>
                       Starts at ${formatClock(d.start)}<br/>
                       Lasts ${Math.round((d.end - d.start) / 60)} min`);

            svg.selectAll(".hypno-seg")
                .filter(s => s === d)
                .style("stroke-width", "7px");
        })
        .on("mousemove", function (event) {
            d3.select("#tooltip")
                .style("left", (event.pageX + 15) + "px")
                .style("top", (event.pageY - 20) + "px");
        })
        .on("mouseout", function (event, d) {
            d3.select("#tooltip")
                .style("display", "none");

            svg.selectAll(".hypno-seg")
                .filter(s => s === d)
                .style("stroke-width", null);
        });
}

// Adds a legend so users can decode the band colors
function drawHypLegend(svg) {
    const legendItems = ["Awake", "Stage 1", "Stage 2", "Stage 3", "REM"];

    const legendSize = 11;
    const legendSpacing = Math.min(150, hypWidth / legendItems.length);

    const legend = svg.append("g")
        .attr("class", "healthy-legend")
        .attr("transform", `translate(0, ${-18})`);

    legend.selectAll(".legend-square")
        .data(legendItems)
        .enter()
        .append("rect")
        .attr("class", "legend-square")
        .attr("x", (d, i) => i * legendSpacing)
        .attr("y", -legendSize)
        .attr("width", legendSize)
        .attr("height", legendSize)
        .style("fill", d => stageColors[d]);

    legend.selectAll(".legend-label")
        .data(legendItems)
        .enter()
        .append("text")
        .attr("class", "legend-label")
        .attr("x", (d, i) => i * legendSpacing + 16)
        .attr("y", 0)
        .text(d => d)
        .attr("text-anchor", "start");
}

// Fill a panel's summary strip (computed from that subject's data)
function fillHypStats(statsId, data) {
    const total  = data.reduce((s, d) => s + d.duration, 0);
    const asleep = data.filter(d => d.stage !== "Awake" && d.stage !== "Unknown");
    const tst    = asleep.reduce((s, d) => s + d.duration, 0);
    const onset  = data.find(d => d.stage !== "Awake" && d.stage !== "Unknown");
    const sol    = onset ? onset.time : 0;
    const share  = name => data.filter(d => d.stage === name).reduce((s, d) => s + d.duration, 0) / tst * 100;

    const cells = [
        ["Total sleep",          (tst / 3600).toFixed(1) + " h"],
        ["Sleep efficiency",     (tst / total * 100).toFixed(0) + "%"],
        ["Time to fall asleep",  (sol / 60).toFixed(0) + " min"],
        ["Deep sleep (N3)",      share("Stage 3").toFixed(0) + "%"],
        ["REM",                  share("REM").toFixed(0) + "%"]
    ];

    // Ensure the container carries the styling class, then fill it. Adding the
    // class here means the panel's markup works with or without class="hyp-stats".
    d3.select("#" + statsId)
        .classed("hyp-stats", true)
        .html(
            cells.map(c => `<div class="stat"><span class="stat-val">${c[1]}</span><span class="stat-lbl">${c[0]}</span></div>`).join("")
        );
}

// Small clock-style formatter for the tooltip (elapsed time)
function formatClock(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.round((seconds % 3600) / 60);
    return h + "h " + String(m).padStart(2, "0") + "m";
}

// on load, draw every hypnogram (healthy baseline + the three disorders)
window.addEventListener("load", function () {
    // Visualization 3 — healthy baseline
    drawHypnogram({visId: "vis-healthy", statsId: "healthyStats",
                   dataPath: "data/sub-III002_task-sleep_events.tsv"});

    // Visualization 2 — spiral showing repeated cycles for subject III002
    drawSleepSpiral({visId: "vis-spiral", statsId: "spiralStats",
                     dataPath: "data/sub-III002_task-sleep_events.tsv"});

    // Visualization 4 — three common sleep disorders
    drawHypnogram({visId: "vis-snore", statsId: "snoreStats",
                   dataPath: "data/sub-I050_task-sleep_events.tsv"});
    drawHypnogram({visId: "vis-apnea", statsId: "apneaStats",
                   dataPath: "data/sub-I074_task-sleep_events.tsv"});
    drawHypnogram({visId: "vis-mood", statsId: "moodStats",
                   dataPath: "data/sub-I044_task-sleep_events.tsv"});
});