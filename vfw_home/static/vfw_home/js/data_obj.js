/*
 * Project Name: V-FOR-WaTer
 * Author: Marcus Strobl
 * Contributors: Safa Bouguezzi
 * License: MIT License
 */

/**
 * Represents a data set of the VFW datasets.
 * create new object with new vfw.datasets.DataObj(json).
 *
 * @class
 * @memberof vfw.datasets
 *
 * @param {object} data - The data that the object should contain.
 */
vfw.datasets.DataObj = class {
    orgID = "";
    uuID = "";
    workID = "";
    abbr = "";
    name = "";
    unit = "";
    title = "";
    datasetTitle = "";
    type = "";
    start = "";
    end = "";
    inputs = {};
    outputs = {};
    location = {};
    geom = {};
    isGroupMember = "";
    group = "";
    source = "";

    constructor(data, newElement=true) {
        const defaultParams = {
            orgID: "",  // used also as ID for buttons and in session storage
            uuID: "",
            workID: "",
            // source: "",
            abbr: "",
            name: "",
            unit: "",
            title: "",
            datasetTitle: "",  // the dataset's actual Entries.title, as opposed to the variable-description `title` used for the tooltip
            type: "",   // datatype for combining datasets in workspace
            start: "",  // min selection
            end: "",    // max selection
            dateTimeLimits: [],  // [minDateTime, maxDateTime]
            spatialLimit: [],
            inputs: {},
            outputs: {},
            location: {},   // {type: string, coordinates: [lat, lon]
            geom: {},
            isGroupMember: "",
            group: "",
            groupID: "",
            DBgroup: "",
            DBgroupID: "",
            source: "", //this.setSource(),
            sessionStorage: "",
        };
        this.htmlName = "";  // run createHtmlName to fill this
        this.inputs = [];
        this.noData = "";  // TODO: what was the purpose of this variable again?
        this.title = "";
        this.isResult = false;
        this.url = window.location.pathname;

        Object.assign(this, {...defaultParams, ...data});

        if (!this.orgID) {
            console.error("Error creating Data Object. An orgID is required to create Data Object.");
            return
        }
        // if (Array.isArray(this.inputs) && this.inputs.length) {
        if (this.isResult) {
            this.storeKey = "resultBtn";
            this.btnPosition = "";
        } else {
            this.storeKey = "dataBtn";
            this.btnPosition = "workspace";
            // this.btnPosition = "sidebtn";
        }

        this._setTitle();
        this._createHtmlName();
        this._setSource();
        if (this.group.trim().length !== 0) {
            this.isGroupMember = true;
            this._buildHtmlGroup()
        }
        this._placeHtmlButton();
        if (newElement) {
            this.save(data);
        }
        /*if (this.url !== `/home/`) {
            this._update()
        }*/
    }

    /**
     * Retrieves a plot of the represented data from the server and displays it on the page.
     *
     * @returns {void}
     */
    getPlot() {
        console.log('getPlot: ')
        vfw.html.loaderOverlayOn();
        console.log('this: ', this)
        $.ajax({
            url: vfw.var.DEMO_VAR + "/home/previewplot",
            datatype: 'json',
            data: {
                preview: this.orgID,
                'csrfmiddlewaretoken': vfw.var.csrf_token,
                startdate: this.start,
                enddate: this.end,
            }, // data sent with post
        })
            .done(function (requestResult) {
                console.log('make a previewplot')
                console.log('requestResult: ', requestResult)
                if ('html' in requestResult) {
                    document.getElementById("mod_result").innerHTML = requestResult.html; // add plot
                } else {  // plot from bokeh
                    vfw.var.obj.bokehImage = requestResult;
                    vfw.html.place_html_with_js("mod_result", requestResult)
                }
                vfw.html.resultModal.style.display = "block";
            })
            .fail(function (e) {
                console.error('Fehler: ', e)
            })
            .always(function () {
                vfw.html.loaderOverlayOff();
            })
    }

    /**
     * Creates the unique ID of an HTML element.
     *
     * The ID is composed of three parts: btnPosition, workID, and orgID.
     *
     * @return {string} The unique ID of the HTML element.
     */
    htmlElementID() {
        return this.btnPosition + this.workID + this.orgID; // storeID;  // TODO: not sure what storeID should be or any other ID here...}
    }

    ensureDownloadPopup() {
        let el = document.getElementById("download-status");

        if (!el) {
            el = document.createElement("div");
            el.id = "download-status";
            el.style.position = "fixed";
            el.style.bottom = "20px";
            el.style.right = "20px";
            el.style.background = "#2c7";
            el.style.color = "white";
            el.style.padding = "10px 15px";
            el.style.borderRadius = "6px";
            el.style.display = "none";
            el.style.zIndex = "9999";
            el.style.fontSize = "14px";
            el.style.boxShadow = "0 2px 6px rgba(0,0,0,0.3)";
            document.body.appendChild(el);
        }

        return el;
    }

    showDownloadStatus(msg, duration = 3000, color = "#2c7") {
        const el = this.ensureDownloadPopup();
        el.innerText = msg;
        el.style.background = color;
        el.style.display = "block";

        setTimeout(() => {
            el.style.display = "none";
        }, duration);
    }
    /**
     * Removes data from portal and session storage.
     *
     * @param {string} [removeData=this.orgID] - The identifier of the data to be removed.
     * @return {void}
     */
    removeData(removeData = this.orgID) {  // TODO: removeData var should be taken from this!
        /** remove data from portal: **/
        document.getElementById(this.htmlElementID()).remove();

        /** remove data from session: **/
        let workspaceData = JSON.parse(sessionStorage.getItem(this.storeKey));

        delete workspaceData[removeData];
        delete vfw.datasets.dataObjects[removeData];
        sessionStorage.setItem(this.storeKey, JSON.stringify(workspaceData))
        sessionStorageData = workspaceData  // is this already in use somewhere? Then add it also in Result Buttons
    }


    Downloadcsv = function() {
        vfw.html.loaderOverlayOn();
        const obj = this;
        $.ajax({
            url: vfw.var.DEMO_VAR + "/home/datasetdownload",
            datatype: 'json', 
            data: {
                csv: obj.orgID, 
            },
        })
        .done(function(csvData) {
            const blob = new Blob([csvData], {type: "text/csv;charset=utf-8"});
            saveAs(blob, vfw.datasets.dataObjects[obj.orgID].name  + ".csv"); 
            // saveAs(blob, vfw.var.taskItemInContext.getAttribute("btnName")  + ".csv"); 

        })
        .fail(function(error) {
            console.error('Download failed', error);
        })
        .always(function() {
            vfw.html.loaderOverlayOff();
        });
    };


    DownloadGeoJSON = function() {
        const obj = this; 
        $.ajax({
            url: vfw.var.DEMO_VAR + "/home/datasetdownload", 
            datatype: 'json', 
            data: {
                geojson: obj.orgID, 
            },
        })
        .done(function(geojsonData) {
            const blob = new Blob([JSON.stringify(geojsonData)], {type: "application/json"});
            saveAs(blob, vfw.datasets.dataObjects[obj.orgID].name  + ".geojson"); 
        })
        .fail(function(error) {
            console.error('Download failed', error);
        })
        .always(function() {
            vfw.html.loaderOverlayOff();
        });
    };


    Downloadshp = function() {
        vfw.html.loaderOverlayOn();
        const obj = this;

        $.ajax({
            url: vfw.var.DEMO_VAR + "/home/datasetdownload",
            method: "GET",
            data: {
                shp: obj.orgID,
            },
            xhrFields: {
                responseType: "blob"
            },
        })
        .done(function(blob) {
            saveAs(blob, vfw.datasets.dataObjects[obj.orgID].name + ".zip");
        })
        .fail(function(error) {
            console.error("Download SHP failed", error);
        })
        .always(function() {
            vfw.html.loaderOverlayOff();
        });
    };

    DownloadXML = function() {
        window.location.href = vfw.var.DEMO_VAR + "/home/datasetdownload?xml=" + this.orgID;
    };

    // DownloadTIF = function() {
    //     window.location.href = vfw.var.DEMO_VAR + "/home/datasetdownload?tif=" + this.orgID;
    // };

    DownloadClippedTIF = function() {
        const map = vfw.map.olmap;
        const extent = map.getView().calculateExtent(map.getSize());
        const bbox = extent.join(",");

        const url =
            vfw.var.DEMO_VAR +
            "/home/datasetdownload?clipped_tif=" + this.orgID +
            "&bbox=" + encodeURIComponent(bbox) +
            "&srid=3857";
        this.showDownloadStatus("Preparing download... ⏳", 3000, "#f39c12");

        fetch(url)
            .then(response => {
                if (!response.ok) {
                    return response.text().then(msg => {
                        this.showDownloadStatus(msg, 6000, "#e74c3c");;
                        throw new Error(msg);
                    });
                }
                return response.blob();
            })
            .then(blob => {
                this.showDownloadStatus("Download started ✅", 3000, "#27ae60");
                const downloadUrl = window.URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = downloadUrl;
                a.download = "dataset_" + this.dbID + "_clipped.tif";
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(downloadUrl);
            })
            .catch(err => console.warn(err));
    };

    DownloadClippedNetCDF = function() {
        // const map = vfw.map.olmap;
        // const extent = map.getView().calculateExtent(map.getSize());
        // const bbox = extent.join(",");

        // window.location.href =
        //     vfw.var.DEMO_VAR +
        //     "/home/datasetdownload?clipped_nc=" + this.orgID +
        //     "&bbox=" + encodeURIComponent(bbox) +
        //     "&srid=3857";

        const map = vfw.map.olmap;
        const extent = map.getView().calculateExtent(map.getSize());
        const bbox = extent.join(",");

        const url =
            vfw.var.DEMO_VAR +
            "/home/datasetdownload?clipped_nc=" + this.orgID +
            "&bbox=" + encodeURIComponent(bbox) +
            "&srid=3857";
        this.showDownloadStatus("Preparing download... ⏳", 3000, "#f39c12");

        fetch(url)
            .then(response => {
                if (!response.ok) {
                    return response.text().then(msg => {
                        this.showDownloadStatus(msg, 6000, "#e74c3c");;
                        throw new Error(msg);
                    });
                }
                return response.blob();
            })
            .then(blob => {
                this.showDownloadStatus("Download started ✅", 3000, "#27ae60");
                const downloadUrl = window.URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = downloadUrl;
                a.download = "dataset_" + this.dbID + "_clipped.nc";
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(downloadUrl);
            })
            .catch(err => console.warn(err));
    
    };

    
    DownloadFullTIF = function() {
        const obj = this;

        $.ajax({
            url: vfw.var.DEMO_VAR + "/home/datasetdownload",
            method: "GET",
            data: { raster_info: obj.orgID },
        }).done(function(info) {
            if (info.file_count > 3) {
                const msg =
                    "This raster dataset is large:\n\n" +
                    "Files: " + info.file_count + "\n" +
                    "Size: " + info.size_mb + " MB\n\n" +
                    "Direct full download is disabled for the portal demo.\n" +
                    "Download the file list instead?";

                if (confirm(msg)) {
                    window.location.href =
                        vfw.var.DEMO_VAR + "/home/datasetdownload?tif_list=" + obj.orgID;
                }
            } else {
                window.location.href =
                    vfw.var.DEMO_VAR + "/home/datasetdownload?tif=" + obj.orgID;
            }
        });
    };


    DownloadFullNetCDF = function() {
        const obj = this;

        $.ajax({
            url: vfw.var.DEMO_VAR + "/home/datasetdownload",
            method: "GET",
            data: { nc_info: obj.orgID },
        }).done(function(info) {
            if (info.file_count > 3) {
                const msg =
                    "This NetCDF dataset is large:\n\n" +
                    "Files: " + info.file_count + "\n" +
                    "Size: " + info.size_mb + " MB\n\n" +
                    "Direct full download is disabled for the portal demo.\n" +
                    "Download the file list instead?";

                if (confirm(msg)) {
                    window.location.href =
                        vfw.var.DEMO_VAR + "/home/datasetdownload?nc_list=" + obj.orgID;
                }
            } else {
                window.location.href =
                    vfw.var.DEMO_VAR + "/home/datasetdownload?nc=" + obj.orgID;
            }
        });
    };

    /**
     * Saves data to session storage.
     * @param {Object} data - The data to be saved.
     * @param {boolean} [update=false] - Indicates whether to update existing data or not.
     * @return {void}
     */
    save(data, update = false) {
        console.log('+++++++++ nooooo i save')
        let stored;
        data['inSessionStorage'] = true;
        if (sessionStorage.getItem(this.storeKey)) {
            stored = JSON.parse(sessionStorage.getItem(this.storeKey));
            if (update || !stored[this.orgID]) {
                stored[this.orgID] = data;
            }
            sessionStorage.setItem(this.storeKey, JSON.stringify(stored))
            sessionStorageData = stored;
        } else {
            let sessionEntry = {};
            if (this.orgID) {
                sessionEntry[this.orgID] = data;
            } else {
                sessionEntry[this.orgID] = this.name;
            }
            sessionStorage.setItem(this.storeKey, JSON.stringify(sessionEntry));
            sessionStorageData = data
        }
    }

    // groupName = vfw.sidebar.set_group_btn_name(modal_input.outputName, 'resultBtn');

    /** Several functions to fill and show a context menu
     * - actually its a more user friendly  dropdown instead of a context menu -
     * **/
    showContextMenu() {
        // TODO: used modal instead of context => rename and remove unnecessary code like action in createContextMenu
        let htmlElements = `<ul class="context-menu__items">${this._createContextMenu(this.orgID)}</ul>`

        vfw.sidebar.html.contextModal.open(htmlElements)
    }

    /**
     * Builds the HTML group panel content.
     *
     * @returns {string} The HTML code for the group panel.
     */
    _buildHtmlGroup() {
        let html = `<div class="grouppanel content">${this.group}</div>`
    }

    /**
     * Create a context menu for the given dataset according to its datatype.
     *
     * @param {string} orgID - The ID of the organization.
     * @return {string} - The HTML elements of the context menu.
     */
    _createContextMenu(orgID) {
        // let menu = document.querySelector("#context-menu")
        // let menu = document.getElementById("context-menu")
        let htmlElements = ""
        let itemParams = {
            "geometry": [
                ["Downloadshp", "fa-download", gettext("Download data") + " (.shp)"],
                ["RemoveDataSet", "fa-eraser", gettext("Remove dataset")]
            ],
            "timeseries": [
                ["Plot", "fa-eye", gettext("Plot data"), "getPlot"],
                // ["DownloadXML", "fa-download", gettext("Download metadata") + " (.xml)", "DownloadXML"],
                ["Downloadcsv", "fa-download", gettext("Download data") + " (.csv)", "Downloadcsv"],
                ["DownloadGeoJSON", "fa-download", gettext("DDownload location") + " (.geojson)", "DownloadGeoJSON"],
                ["Downloadshp", "fa-download", gettext("Download location") + " (.shp)", "Downloadshp"],
                ["RemoveDataSet", "fa-eraser", gettext("Remove dataset"), "removeData"]
            ],
            "default": [
                ["RemoveDataSet", "fa-eraser", gettext("Remove dataset"), "removeData"]
            ],
            // "raster": [
            //     ["DownloadTIF", "fa-download", gettext("Download full raster (.tif)"), "DownloadTIF"],
            //     ["DownloadNetCDF", "fa-download", gettext("Download full raster (.nc)"), "DownloadNetCDF"],
            //     ["DownloadClippedTIF", "fa-crop", gettext("Download visible area clipped (.tif)"), "DownloadClippedTIF"],
            //     ["RemoveDataSet", "fa-eraser", gettext("Remove dataset"), "removeData"]
            // ]

            "raster": []
    };

        let path = this.datasource_path || "";

        let isTif =
            path.includes(".tif") ||
            path.includes(".tiff");

        let isNc =
            path.includes(".nc") ||
            path.includes(".nc4") ||
            path.includes(".netcdf") ||
            path.includes(".cdf");
        
        console.log("DATA OBJECT:", orgID, this.type, this.datasource_path);
        // console.log("DATA OBJECT:", orgID, this.type, this.datasource_path);
        if (this.type === "raster" && !path) {
            isTif = true;
            isNc = true;
        }
        if (isTif) {
            itemParams["raster"].push(
                ["DownloadFullTIF", "fa-download", gettext("Download full raster / file list") + " (.tif)", "DownloadFullTIF"],
                ["DownloadClippedTIF", "fa-crop", gettext("Download visible area clipped") + " (.tif)", "DownloadClippedTIF"]
            );
        }

        if (isNc) {
            itemParams["raster"].push(
                ["DownloadFullNetCDF", "fa-download", gettext("Download full raster / file list") + " (.nc)", "DownloadFullNetCDF"],
                ["DownloadClippedNetCDF", "fa-crop", gettext("Download visible area clipped") + " (.nc)", "DownloadClippedNetCDF"]
            );
        }

        itemParams["raster"].push(
            ["RemoveDataSet", "fa-eraser", gettext("Remove dataset"), "removeData"]
        );
        // }

        /** Build a html button for the context menu
         *
         * */
        function createMenuItem(action, iconClass, name, func) {

            htmlElements += `<li class="context-menu__item"> ` +
                `<a class="context-menu__link" data-action=${action} ` +
                `onclick=vfw.datasets.dataObjects['${orgID}'].${func}('${orgID}') > ` +
                `<i class="fa ${iconClass}"></i> ${name}</a>` +
                `</li>`
        }

        if (this.type in itemParams) {
            itemParams[this.type].forEach((value) => createMenuItem(...value))
        } else {
            itemParams["default"].forEach((value) => createMenuItem(...value))
        }

        return htmlElements

        // function contextMenuElement (dataAction, iconClass, transText, addText="", title) {
        //     let listElement = '<li className="context-menu__item">' +
        //         '<a href="#" className="context-menu__link" data-action=${dataAction}>' +
        //         '<i className="fa ${iconClass}"></i>{% trans " ${transText}" %} ${addText}' +
        //         '</a>' +
        //         '</li>'
        //     $(listElement).on('click', function () { dataAction });

    }

    /**
     * Creates an HTML button element with drag and drop functionality in the sidebar.
     *
     * @return {string} - The HTML string of the button element.
     */
    _createHtmlButton() {
        /** set where to place the button **/
        let dragHtml = "";
        if (this.url === '/workspace/') {
            dragHtml = 'draggable="true" ondragstart="dragstart_handler(event)"'
        }
        /** the dataset's actual title; fall back to the condensed variable name if a title wasn't sent (e.g. drawn/uploaded selections) **/
        let displayTitle = this.datasetTitle || this.htmlName;
        return `<li ` + dragHtml + ` class="ds-item" data-sessionstore=${this.storeKey} ` +
            `data-orgid="${this.orgID}" ` +
            `data-id="${this.orgID}" btnName="${this.htmlName}" ` +
            `data-btnName="${this.htmlName}" id="${this.htmlElementID()}">` +
            `<span class="ds-item__type-dot ${this.type}" title="Type: ${this.type}"></span>` +
            `<span class="ds-item__info">` +
            `<span class="ds-item__name ${this.noData}" title="${this.title}">${displayTitle}</span>` +
            `<span class="ds-item__meta">` +
            `<span class="ds-item__meta-part">${this.type}</span>` +
            `<span class="ds-item__meta-part">${this.name}</span>` +
            `<span class="ds-item__meta-part">ID ${this.dbID}</span>` +
            `</span>` +
            `</span>` +
            `<span class="ds-item__actions">` +
            `<a onclick="vfw.datasets.dataObjects['${this.orgID}'].showContextMenu('${this.orgID}')" ` +
            `class="ds-item__btn" title="Options"><i class="fa fa-ellipsis-v"></i></a>` +
            `<a onclick="vfw.datasets.dataObjects['${this.orgID}'].removeData('${this.orgID}')" ` +
            `class="ds-item__btn ds-item__btn--remove" title="Remove"><i class="fa fa-times"></i></a>` +
            `</span>` +
            `</li>`;
    }

    /**
     * Create a name for buttons according to the length of the name string
     */
    _createHtmlName() {
        let vnLen = this.name.length;
        if (this.source === "userUpload") {
            this.htmlName = this.name.slice(0, 17);
        } else if (vnLen + this.abbr.length + this.unit.length <= 13) {
            if (this.abbr !== "" && this.unit !== "") {
                this.htmlName = this.name + '(' + this.abbr + ' in ' + this.unit + ') - ' + this.dbID;
            } else {
                this.htmlName = this.name + ' - ' + this.dbID;
            }

        } else if (vnLen + this.abbr.length <= 15) {
            this.htmlName = this.name + '(' + this.abbr + ') - ' + this.dbID;
        } else if (vnLen <= 17) {
            this.htmlName = this.name + ' - ' + this.dbID;
        } else {
            this.htmlName = this.abbr + ' in ' + this.unit + ' - ' + this.dbID;
        }
        //     check if the name is unique and append a number if not
        let newName = this.htmlName;
        if (sessionStorage.getItem(this.storeKey)) {
            let result_btns = JSON.parse(sessionStorage.getItem(this.storeKey));
            let i = 0;
            while (Object.keys(result_btns).includes(newName)) {
                newName = name + i++;
            }
        }
        this.htmlName = newName;
    }

    _loadPlot() {
        $.ajax({
            url: vfw.var.DEMO_VAR + "/home/previewplot",
            datatype: 'json',
            data: {
                preview: this.id,
                'csrfmiddlewaretoken': vfw.var.csrf_token,
                startdate: this.start,
                enddate: this.end,
            }, // data sent with post
        })
    }

    _placeHtmlButton() {
        document.getElementById(this.btnPosition).innerHTML += this._createHtmlButton();
    }

    _replaceHtmlButton() {
        let thisHtmlButton = document.getElementById(this.htmlElementID())
        $(thisHtmlButton).replaceWith(this._createHtmlButton());
    }

    async _requestData(url, data) {
        let preloadData = {};
        return new Promise((resolve, reject) => {
                $.ajax({
                    url: vfw.var.DEMO_VAR + url,
                    // dataType: 'json',
                    "timeout": 5000,
                    data: {
                        dbload: JSON.stringify(data), 'csrfmiddlewaretoken': vfw.var.csrf_token,
                    }, /** data sent with post request **/
                })
                    .done(resultJson => {
                        preloadData = resultJson;
                        resolve(resultJson);
                    })
                    .fail(wpsDBInfo => {
                        console.error('Error in preload of data. ', wpsDBInfo)
                        reject(wpsDBInfo);
                    });
            }
        )
    }

    _setSource() {
        if (this.source) {
            if (this.source.substring(0, 2) === 'db') {
                this.source = 'db'
            } else if (this.source.substring(0, 3) === 'wps') {
                this.source = 'wps'
            }
        } else {
            this.source = ''
        }
    }

    _setTitle() {
        if (this.type == null) {
            this.noData = "noDataBtn";
            this.title = "Internal error. No data available for this metadata record.";
        } else {
            this.title = `${this.name} (${this.abbr} in ${this.unit})`;
        }
    }

    async _update() {
        /**
         * Ensure datasets without type will not be loaded (because usually they have no actual data)
         * Function to make data available before the user runs a tool. Was used to improve user experience.
         * TODO: Not used now, with processes that need only IDs. Maybe usable at a later state again.
         **/
        if (!this.type) return

        if (this.source === 'db') {
            let preloadData = {
                key_list: ['entry_id', 'uuid', 'start', 'end'],
                value_list: [this.orgID.toString(), this.uuID, this.start, this.end],
                dataset: this.orgID
            };
            let wpsDBInfo = await this._requestData("/workspace/dbload", preloadData)
            if (wpsDBInfo.Error) {
                console.warn(wpsDBInfo.Error)
                return
            }
            if (wpsDBInfo['id'].substring(0, 3) === 'wps') {
                /** update properties **/
                this.source = wpsDBInfo['id'].substring(0, 3);
                this.dbID = wpsDBInfo['id'].substring(3,);
                this.inputs = wpsDBInfo['inputs'];
                /** adjust html and sessionStorage **/
                let properties = {};
                for (const key of Object.keys(this)) {
                    properties[key] = this[key];
                }
                this.save(properties, true)
                this._createHtmlName()
                this._createHtmlButton()
                this._replaceHtmlButton()
            }
        }
    }

    _updateGeom(data) {
        this.geom = data["geom"];
    }
//
//         `<nav id="context-menu" className="context-menu">
//     <ul className="context-menu__items">
//       <li className="context-menu__item">
//         <a href="#" className="context-menu__link" data-action="View"><i className="fa fa-eye"></i>{% trans " View metadata" %}</a>
//       </li>
//       <li className="context-menu__item">
//         <a href="#" className="context-menu__link context-menu-plot" data-action="Plot"><i className="fa fa-eye"></i>{% trans " Plot data" %}</a>
//       </li>
//       <li className="context-menu__item">
//         <a href="#" className="context-menu__link" data-action="Downloadcsv"><i className="fa fa-download"></i>{% trans " Download data" %} (.csv)</a>
//       </li>
//       <li className="context-menu__item">
//         <a href="#" className="context-menu__link" data-action="Downloadshp"><i className="fa fa-download"></i>{% trans " Download data" %} (.shp)</a>
//       </li>
//       <li className="context-menu__item">
//         <a href="#" className="context-menu__link" data-action="Downloadxml"><i className="fa fa-download"></i>{% trans " Download metadata" %} (.xml)</a>
//       </li>
// {#        TODO: Find data format to download data and metadata as well - maybe extent shp#}
// {% comment %}      <li className="context-menu__item">
//         <a href="#" className="context-menu__link" data-action="DownloadDMD"><i className="fa fa-download"></i>{% trans " Download data & metadata" %}</a>
//       </li>{% endcomment %}
//       <li className="context-menu__item">
//         <a href="#" className="context-menu__link" data-action="Remove"><i className="fa fa-eraser"></i>{% trans " Remove dataset" %}</a>
//       </li>
//     </ul>
//   </nav>`
//     }
}
