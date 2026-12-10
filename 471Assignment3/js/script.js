// margin code
const margin = {top: 60, right: 40, bottom: 80, left: 125};
const width = 800 - margin.left - margin.right;
const height = 600 - margin.top - margin.bottom;

// global variables that store the sleep data and scales
let allData = [];
let xScale, yScale;

// Sleep stages and their colors
// Darker blue represents deeper sleep; yellow represents being awake.
const stageOrder = ["Awake", "REM", "Stage 1", "Stage 2", "Stage 3"];

const stageColors = {
    "Awake": "#f2d77a",
    "Stage 1": "#9ba9d8",
    "Stage 2": "#5277b9",
    "Stage 3": "#172f68",
    "REM": "#63a9a6"
};

// Descriptions adapted from the NHLBI information provided
const stageDescriptions = {
    "Awake": "The awake stage is when you are in neither REM or non-REM sleep. Throughout the night, this stage may be skipped over.",
    "Stage 1": "Stage 1 is the transition between wakefulness and sleep. It is the lightest stage of non-REM sleep.",
    "Stage 2": "When you reach Stage 2, you are in a light, non-REM sleep. You cycle through Stage 2 multiple times a night, and each round usually lasts longer than the one before",
    "Stage 3": "Stage 3 is called deep sleep or slow-wave sleep, based on a particular pattern that appears in measurements of brain activity. You usually spend more time in this stage early in the night.",
    "REM": "During REM sleep, your eyes twitch and your brain is active. Brain activity is similar to waking hours, and dreaming usually happens during this stage. Your muscles normally become limp to help prevent you from acting out your dreams."
};

// Example points for ONE 90-minute cycle.
// The vertical position represents the sleep stage, not a measured quantity.
const sleepCycle = [
    {time: 0, stage: "Awake", level: 0, description: stageDescriptions["Awake"]},
    {time: 5, stage: "Stage 1", level: 2, description: stageDescriptions["Stage 1"]},
    {time: 15, stage: "Stage 2", level: 3, description: stageDescriptions["Stage 2"]},
    {time: 35, stage: "Stage 3", level: 4, description: stageDescriptions["Stage 3"]},
    {time: 55, stage: "Stage 3", level: 4, description: stageDescriptions["Stage 3"]},
    {time: 65, stage: "Stage 2", level: 3, description: stageDescriptions["Stage 2"]},
    {time: 78, stage: "REM", level: 1, description: stageDescriptions["REM"]},
    {time: 90, stage: "Awake", level: 0, description: stageDescriptions["Awake"]}
];

// Load the data after the page is loaded
function init() {
    // In this example, the data is stored directly in an array instead of a CSV.
    allData = sleepCycle;

    // Initial rendering steps
    updateAxes();
    updateVis();
    addLegend();

    // Show the first stage explanation when the page loads
    showStageInfo(allData[1]);
}

// Draw x and y axes
// Add ticks and labels, and make sure everything lines up
function updateAxes() {
    // Remove old axes and labels before redrawing
    svg.selectAll(".axis").remove();
    svg.selectAll(".axis-label").remove();

    // x scale: time in minutes, from 0 to 90
    xScale = d3.scaleLinear()
        .domain([0, 90])
        .range([0, width]);

    const xAxis = d3.axisBottom(xScale)
        .tickValues([0, 15, 30, 45, 60, 75, 90])
        // .tickFormat(d => (d / 60).toFixed(2).replace(/0+$/, "").replace(/\\.$/, "") + " h");

    svg.append("g")
        .attr("class", "axis x-axis")
        .attr("transform", `translate(0, ${height})`)
        .call(xAxis);

    // y scale: sleep stage
    // The higher the level, the deeper the sleep stage.
    yScale = d3.scaleLinear()
        .domain([0, 4])
        .range([height, 0]);

    const yLabels = {
        0: "Awake",
        1: "REM",
        2: "Stage 1",
        3: "Stage 2",
        4: "Stage 3"
    };

    const yAxis = d3.axisLeft(yScale)
        .tickValues([0, 1, 2, 3, 4])
        .tickFormat(d => yLabels[d]);

    svg.append("g")
        .attr("class", "axis y-axis")
        .call(yAxis);

    // Add axis labels
    svg.append("text")
        .attr("x", width / 2)
        .attr("y", height + margin.bottom - 20)
        .attr("text-anchor", "middle")
        .text("Time in one sleep cycle (minutes)")
        .attr("class", "axis-label");

    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -height / 2)
        .attr("y", -margin.left + 25)
        .attr("text-anchor", "middle")
        .text("Sleep stage")
        .attr("class", "axis-label");
}

// Draws or updates the sleep-cycle line and points
function updateVis() {
    // Remove the old line segments before drawing the updated visualization
    svg.selectAll(".sleep-line").remove();

    // Draw each line segment separately so each sleep stage has its own color
    for (let i = 0; i < allData.length - 1; i++) {
        const currentPoint = allData[i];
        const nextPoint = allData[i + 1];

        svg.append("line")
            .attr("class", "sleep-line")
            .attr("x1", xScale(currentPoint.time))
            .attr("y1", yScale(currentPoint.level))
            .attr("x2", xScale(nextPoint.time))
            .attr("y2", yScale(nextPoint.level))
            .style("stroke", stageColors[nextPoint.stage]);
    }

    // Bind data to points. The time value is unique for each point.
    svg.selectAll(".sleep-point")
        .data(allData, d => d.time)
        .join(
            // Enter: add a point for each sleep-stage observation
            function(enter) {
                return enter
                    .append("circle")
                    .attr("class", "sleep-point")
                    .attr("cx", d => xScale(d.time))
                    .attr("cy", d => yScale(d.level))
                    .attr("r", 8)
                    .style("fill", d => stageColors[d.stage])
                    .on("mouseover", function(event, d) {
                        // Show a tooltip when the user hovers over a point
                        d3.select("#tooltip")
                            .style("display", "block")
                            .html(`<strong>${d.stage}</strong><br/>
                                   Time: ${d.time} minutes<br/>
                                   Click for more information.`)
                            .style("left", (event.pageX + 15) + "px")
                            .style("top", (event.pageY - 20) + "px");

                        d3.select(this)
                            .style("stroke", "#222")
                            .style("stroke-width", "4px");
                    })
                    .on("mouseout", function() {
                        d3.select("#tooltip")
                            .style("display", "none");

                        d3.select(this)
                            .style("stroke", "white")
                            .style("stroke-width", "2px");
                    })
                    .on("click", function(event, d) {
                        showStageInfo(d);

                        // Highlight the selected point
                        svg.selectAll(".sleep-point")
                            .classed("selected", p => p.time === d.time);
                    });
            },
            // Update: reposition existing points
            function(update) {
                return update
                    .attr("cx", d => xScale(d.time))
                    .attr("cy", d => yScale(d.level))
                    .style("fill", d => stageColors[d.stage]);
            },
            // Exit: remove points that are no longer in the data
            function(exit) {
                exit.remove();
            }
        );
}

// Update the explanation below the graph when a point is clicked
function showStageInfo(d) {
    d3.select("#stageTitle").text(d.stage);
    d3.select("#stageDescription").text(d.description);
}

// Adds a legend so users can decode the line colors
function addLegend() {
    const legendItems = [
        "Awake",
        "Stage 1",
        "Stage 2",
        "Stage 3",
        "REM"
    ];

    const legendSize = 10;
    const legendSpacing = 125;

    // Draw a colored square for each sleep stage
    svg.selectAll(".legend-square")
        .data(legendItems)
        .enter()
        .append("rect")
        .attr("class", "legend-square")
        .attr("x", (d, i) => i * legendSpacing)
        .attr("y", -margin.top / 2)
        .attr("width", legendSize)
        .attr("height", legendSize)
        .style("fill", d => stageColors[d]);

    // Add the stage name next to each square
    svg.selectAll(".legend-label")
        .data(legendItems)
        .enter()
        .append("text")
        .attr("class", "legend-label")
        .attr("x", (d, i) => i * legendSpacing + 15)
        .attr("y", -margin.top / 2 + legendSize)
        .text(d => d)
        .attr("text-anchor", "start");
}

// on load, do init()
window.addEventListener("load", init);

// Create SVG using the same margin convention as the class example
const svg = d3.select("#vis")
    .append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
    .append("g")
    .attr("transform", `translate(${margin.left}, ${margin.top})`);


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

// Inject the styles the hypnograms need once (so styles.css needs no edits)
function addHypnogramStyles() {
    if (document.getElementById("hypno-style")) return;

    const style = document.createElement("style");
    style.id = "hypno-style";
    style.textContent = `
        .hypno-panel { margin-top: 26px; }
        .hypno-panel h3 { margin: 0 0 2px; color: #172f68; }
        .hypno-connector { fill: none; stroke: #b9c2d0; stroke-width: 1px; stroke-linejoin: round; }
        .hypno-seg { stroke-width: 4px; stroke-linecap: round; transition: stroke-width .1s ease; }
        .hypno-hit { fill: transparent; cursor: default; }
        .rem-band { fill: #63a9a6; opacity: .10; }
        .hyp-stats { display: flex; flex-wrap: wrap; gap: 22px; margin: 10px 0 4px; }
        .hyp-stats .stat { display: flex; flex-direction: column; }
        .hyp-stats .stat-val { font-size: 1.35rem; font-weight: 700; color: #172f68; line-height: 1.1; }
        .hyp-stats .stat-lbl { font-size: .8rem; color: #667; }
        .healthy-legend .legend-label { font-size: 12px; fill: #333; }`;
    document.head.appendChild(style);
}

// on load, draw every hypnogram (healthy baseline + the three disorders)
window.addEventListener("load", function () {
    addHypnogramStyles();

    // Visualization 2 — healthy baseline
    drawHypnogram({visId: "vis-healthy", statsId: "healthyStats",
                   dataPath: "data/sub-III002_task-sleep_events.tsv"});

    // Visualization 3 — three common sleep disorders
    drawHypnogram({visId: "vis-snore", statsId: "snoreStats",
                   dataPath: "data/sub-I050_task-sleep_events.tsv"});
    drawHypnogram({visId: "vis-apnea", statsId: "apneaStats",
                   dataPath: "data/sub-I074_task-sleep_events.tsv"});
    drawHypnogram({visId: "vis-mood", statsId: "moodStats",
                   dataPath: "data/sub-I044_task-sleep_events.tsv"});
});