## Trikot-Studio: Vorschau links, Einstellungen rechts. Die Oberfläche wird im Code gebaut.
## Starten: Szene trikots/szenen/TrikotStudio.tscn öffnen und F6 drücken.
extends Control

var zustand: Dictionary = {}
var ansicht: TrikotAnsicht
var vorlagen: Array = []
var steuer: Dictionary = {}
var status: Label
var _baue := false

func _ready() -> void:
	vorlagen = TrikotDaten.trikots()
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("#d9d6cf")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var reihe := HBoxContainer.new()
	reihe.set_anchors_preset(Control.PRESET_FULL_RECT)
	reihe.add_theme_constant_override("separation", 0)
	add_child(reihe)

	ansicht = TrikotAnsicht.new()
	ansicht.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ansicht.size_flags_vertical = Control.SIZE_EXPAND_FILL
	reihe.add_child(ansicht)

	var seite := PanelContainer.new()
	seite.custom_minimum_size = Vector2(430, 0)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#f4f2ed")
	sb.content_margin_left = 18; sb.content_margin_right = 18; sb.content_margin_top = 14; sb.content_margin_bottom = 14
	seite.add_theme_stylebox_override("panel", sb)
	reihe.add_child(seite)
	var scroll := ScrollContainer.new()
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	seite.add_child(scroll)
	var box := VBoxContainer.new()
	box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	box.add_theme_constant_override("separation", 8)
	scroll.add_child(box)

	_titel(box, "Trikot-Studio")
	var vl := OptionButton.new()
	for t in vorlagen:
		vl.add_item(t["name"])
	vl.item_selected.connect(func(i): _lade(vorlagen[i]))
	_zeile(box, "Vorlage", vl)
	var name_feld := LineEdit.new()
	name_feld.text_changed.connect(func(s): zustand["name"] = s)
	steuer["name"] = name_feld
	_zeile(box, "Name", name_feld)

	_titel(box, "Form")
	var sn := OptionButton.new()
	for k in TrikotDaten.SCHNITTE:
		sn.add_item(TrikotDaten.SCHNITTE[k])
		sn.set_item_metadata(sn.item_count - 1, k)
	sn.item_selected.connect(func(i): _setze("schnitt", sn.get_item_metadata(i)))
	steuer["schnitt"] = sn
	_zeile(box, "Schnitt", sn)
	var mu := OptionButton.new()
	for m in TrikotDaten.MUSTER:
		mu.add_item(m[1])
		mu.set_item_metadata(mu.item_count - 1, m[0])
	mu.item_selected.connect(func(i): _setze("muster", mu.get_item_metadata(i)))
	steuer["muster"] = mu
	_zeile(box, "Muster", mu)

	_titel(box, "Farben")
	for paar in [["farbe1", "Grundfarbe"], ["farbe2", "Musterfarbe"], ["farbe3", "Akzent / Verlauf"], ["kragen", "Kragen"], ["buendchen", "Bündchen"], ["aermel", "Ärmel"]]:
		var cp := ColorPickerButton.new()
		cp.custom_minimum_size = Vector2(0, 30)
		cp.edit_alpha = false
		var key: String = paar[0]
		cp.color_changed.connect(func(c): _setze(key, "#" + c.to_html(false)))
		steuer[key] = cp
		_zeile(box, paar[1], cp)
	for paar in [["aermel_eigen", "Ärmel in eigener Farbe"], ["aermel_uni", "Muster nur auf dem Rumpf"], ["spiegeln", "Muster spiegeln"], ["aermel_tausch", "Ärmel getauscht"]]:
		var cb := CheckBox.new()
		cb.text = paar[1]
		for k in ["font_color", "font_pressed_color", "font_hover_color", "font_hover_pressed_color", "font_focus_color"]:
			cb.add_theme_color_override(k, Color("#1b1e24"))
		var key2: String = paar[0]
		cb.toggled.connect(func(on): _setze(key2, on))
		steuer[key2] = cb
		box.add_child(cb)

	_titel(box, "Muster einstellen")
	for s in [["anzahl", "Anzahl", 1.0, 24.0, 1.0], ["breite", "Breite", 0.0, 1.0, 0.01], ["winkel", "Winkel", 0.0, 80.0, 1.0], ["versatz", "Versatz / Höhe", 0.0, 1.0, 0.01], ["welle", "Welle", 0.0, 2.0, 0.01]]:
		var sl := HSlider.new()
		sl.min_value = s[2]; sl.max_value = s[3]; sl.step = s[4]
		sl.custom_minimum_size = Vector2(0, 24)
		var key3: String = s[0]
		sl.value_changed.connect(func(v): _setze(key3, v))
		steuer[key3] = sl
		_zeile(box, s[1], sl)

	_titel(box, "Wappen")
	var wp := OptionButton.new()
	wp.add_item("ohne")
	wp.set_item_metadata(0, "")
	for w in TrikotDaten.wappen_liste():
		wp.add_item(w)
		wp.set_item_metadata(wp.item_count - 1, w)
	wp.item_selected.connect(func(i): _setze("wappen", wp.get_item_metadata(i)))
	steuer["wappen"] = wp
	_zeile(box, "Wappen", wp)

	_titel(box, "Aktionen")
	var knoepfe := HFlowContainer.new()
	box.add_child(knoepfe)
	_knopf(knoepfe, "Zufällig", _zufall)
	_knopf(knoepfe, "Als PNG speichern", _speichern)
	_knopf(knoepfe, "Alle Vorlagen exportieren", _alle)
	_knopf(knoepfe, "Als Vorlage kopieren", _kopieren)
	status = Label.new()
	status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	status.add_theme_color_override("font_color", Color("#5f6673"))
	box.add_child(status)

	_lade(vorlagen[0])

func _titel(box: VBoxContainer, t: String) -> void:
	var l := Label.new()
	l.text = t.to_upper()
	l.add_theme_color_override("font_color", Color("#1d2b45"))
	l.add_theme_font_size_override("font_size", 13)
	box.add_child(l)

func _zeile(box: VBoxContainer, t: String, c: Control) -> void:
	var h := HBoxContainer.new()
	var l := Label.new()
	l.text = t
	l.custom_minimum_size = Vector2(130, 0)
	l.add_theme_color_override("font_color", Color("#1b1e24"))
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(l)
	h.add_child(c)
	box.add_child(h)

func _knopf(box: Container, t: String, f: Callable) -> void:
	var b := Button.new()
	b.text = t
	b.pressed.connect(f)
	box.add_child(b)

func _setze(k: String, v) -> void:
	if _baue:
		return
	zustand[k] = v
	ansicht.zeige(zustand)

## Vorlage übernehmen und alle Bedienelemente nachziehen.
func _lade(t: Dictionary) -> void:
	_baue = true
	zustand = t.duplicate(true)
	steuer["name"].text = zustand.get("name", "")
	_waehle(steuer["schnitt"], zustand.get("schnitt", "crew"))
	_waehle(steuer["muster"], zustand.get("muster", "einfarbig"))
	_waehle(steuer["wappen"], zustand.get("wappen", ""))
	for k in ["farbe1", "farbe2", "farbe3", "kragen", "buendchen", "aermel"]:
		var std: String = zustand.get("farbe1", "#ffffff") if k == "aermel" else ("#1b1e24" if k == "farbe3" else "#ffffff")
		steuer[k].color = Color(zustand.get(k, std))
	steuer["aermel_eigen"].button_pressed = bool(zustand.get("aermel_eigen", false))
	steuer["spiegeln"].button_pressed = bool(zustand.get("spiegeln", false))
	steuer["aermel_uni"].button_pressed = bool(zustand.get("aermel_uni", false))
	steuer["aermel_tausch"].button_pressed = bool(zustand.get("aermel_tausch", false))
	for k in [["anzahl", 6], ["breite", 0.5], ["winkel", 35], ["versatz", 0], ["welle", 1]]:
		steuer[k[0]].value = float(zustand.get(k[0], k[1]))
	_baue = false
	ansicht.zeige(zustand)

func _waehle(ob: OptionButton, wert: String) -> void:
	for i in ob.item_count:
		if ob.get_item_metadata(i) == wert:
			ob.select(i)
			return

func _zufall() -> void:
	var r := RandomNumberGenerator.new()
	r.randomize()
	var farben := ["#c8102e", "#1d4f9c", "#13284f", "#1f7a45", "#f2c010", "#151515", "#f4f4f2", "#56288a", "#e06a1a", "#23b5b0", "#8c1d2c", "#7fb2e5"]
	var a: String = farben[r.randi() % farben.size()]
	var b: String = farben[r.randi() % farben.size()]
	while b == a:
		b = farben[r.randi() % farben.size()]
	var t := zustand.duplicate(true)
	t["schnitt"] = TrikotDaten.SCHNITTE.keys()[r.randi() % 3]
	t["muster"] = TrikotDaten.MUSTER[r.randi() % TrikotDaten.MUSTER.size()][0]
	t["farbe1"] = a; t["farbe2"] = b; t["farbe3"] = a
	t["kragen"] = b; t["buendchen"] = b
	t["anzahl"] = r.randi_range(3, 10); t["breite"] = r.randf_range(0.3, 0.6)
	_lade(t)

func _speichern() -> void:
	var pfad := "user://trikots/" + TrikotExport.dateiname(zustand) + ".png"
	var err: Error = await TrikotExport.speichern(self, zustand, pfad, 1024)
	status.text = ("Gespeichert: " + ProjectSettings.globalize_path(pfad)) if err == OK else "Speichern fehlgeschlagen (%d)" % err

func _alle() -> void:
	for t in vorlagen:
		await TrikotExport.speichern(self, t, "user://trikots/" + TrikotExport.dateiname(t) + ".png", 1024)
	status.text = "%d Trikots gespeichert in %s" % [vorlagen.size(), ProjectSettings.globalize_path("user://trikots/")]

## Gibt die aktuelle Einstellung als JSON aus (zum Einfügen in daten/trikots.json).
func _kopieren() -> void:
	DisplayServer.clipboard_set(JSON.stringify(zustand))
	status.text = "Einstellung als JSON in die Zwischenablage kopiert – in daten/trikots.json einfügen."
