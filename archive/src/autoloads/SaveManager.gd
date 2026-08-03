extends Node

# Serializes and restores GameState snapshots.

const SAVE_PATH: String = "user://save_slot_1.json"


func save_game() -> void:
	var save_data: Dictionary = {
		"game_year": GameState.game_year,
		"game_speed": GameState.game_speed,
		"is_paused": GameState.is_paused,
		"is_first_playthrough": GameState.is_first_playthrough,
		"planets": GameState.planets,
		"mercury_phase": GameState.mercury_phase,
		"mercury_resources": GameState.mercury_resources,
		"mercury_radiation_clear_year": GameState.mercury_radiation_clear_year,
		"mercury_starting_zone_selected": GameState.mercury_starting_zone_selected,
		"mercury_starting_zone_id": GameState.mercury_starting_zone_id,
		"mercury_node_states": GameState.mercury_node_states,
		"mercury_queue": GameState.mercury_queue,
		"mercury_queue_active_index": GameState.mercury_queue_active_index,
		"mercury_queue_active_remaining_years": GameState.mercury_queue_active_remaining_years,
		"mercury_miners": GameState.mercury_miners,
		"mercury_refinery_assignments": GameState.mercury_refinery_assignments,
		"dyson_energy_watts": GameState.dyson_energy_watts,
		"dyson_panel_count": GameState.dyson_panel_count,
		"dyson_panel_tier": GameState.dyson_panel_tier,
		"dyson_coverage_percent": GameState.dyson_coverage_percent,
		"active_research": GameState.active_research,
		"completed_research_years": GameState.completed_research_years,
		"total_rp_capacity": GameState.total_rp_capacity,
		"used_rp_capacity": GameState.used_rp_capacity,
		"kardashev_level": GameState.kardashev_level,
		"kardashev_tags": GameState.kardashev_tags,
		"culture_event_history": GameState.culture_event_history,
		"culture_event_queue": GameState.culture_event_queue,
		"completed_techs": GameState.completed_techs,
		"completed_milestones": GameState.completed_milestones,
		"naturalist_decisions": GameState.naturalist_decisions,
		"architect_decisions": GameState.architect_decisions,
		"naturalist_ratio": GameState.naturalist_ratio,
		"europa_mission_authorised": GameState.europa_mission_authorised,
		"europa_impact_year": GameState.europa_impact_year,
		"europa_impacted": GameState.europa_impacted,
		"europa_life_confirmed": GameState.europa_life_confirmed,
		"orrery_zoomed_planet": GameState.orrery_zoomed_planet
	}

	var file: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file == null:
		push_warning("SaveManager: failed to open save file for writing at %s" % SAVE_PATH)
		return

	file.store_string(JSON.stringify(save_data, "\t"))
	EventBus.game_saved.emit()


func load_game() -> void:
	if not has_save():
		return

	var file: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		push_warning("SaveManager: failed to open save file for reading at %s" % SAVE_PATH)
		return

	var raw_text: String = file.get_as_text()
	var parsed: Variant = JSON.parse_string(raw_text)
	if not (parsed is Dictionary):
		push_warning("SaveManager: save file is missing or corrupt at %s" % SAVE_PATH)
		return

	var save_data: Dictionary = parsed
	GameState.game_year = float(save_data["game_year"])
	GameState.game_speed = int(save_data["game_speed"])
	GameState.is_paused = bool(save_data["is_paused"])
	GameState.is_first_playthrough = bool(save_data["is_first_playthrough"])
	GameState.planets = save_data["planets"]
	GameState.mercury_phase = int(save_data["mercury_phase"])
	GameState.mercury_resources = save_data["mercury_resources"]
	GameState.mercury_radiation_clear_year = float(save_data["mercury_radiation_clear_year"])
	GameState.mercury_starting_zone_selected = bool(save_data["mercury_starting_zone_selected"])
	GameState.mercury_starting_zone_id = int(save_data["mercury_starting_zone_id"])
	GameState.mercury_node_states = save_data["mercury_node_states"]
	GameState.mercury_queue = save_data["mercury_queue"]
	GameState.mercury_queue_active_index = int(save_data["mercury_queue_active_index"])
	GameState.mercury_queue_active_remaining_years = float(
		save_data["mercury_queue_active_remaining_years"]
	)
	GameState.mercury_miners = save_data["mercury_miners"]
	GameState.mercury_refinery_assignments = save_data["mercury_refinery_assignments"]
	GameState.dyson_energy_watts = float(save_data["dyson_energy_watts"])
	GameState.dyson_panel_count = int(save_data["dyson_panel_count"])
	GameState.dyson_panel_tier = String(save_data["dyson_panel_tier"])
	GameState.dyson_coverage_percent = float(save_data["dyson_coverage_percent"])
	GameState.active_research = save_data["active_research"]
	GameState.completed_research_years = save_data["completed_research_years"]
	GameState.total_rp_capacity = int(save_data["total_rp_capacity"])
	GameState.used_rp_capacity = int(save_data["used_rp_capacity"])
	GameState.kardashev_level = float(save_data["kardashev_level"])
	GameState.kardashev_tags = save_data["kardashev_tags"]
	GameState.culture_event_history = save_data["culture_event_history"]
	GameState.culture_event_queue = save_data["culture_event_queue"]
	GameState.completed_techs = save_data["completed_techs"]
	GameState.completed_milestones = save_data["completed_milestones"]
	GameState.naturalist_decisions = int(save_data["naturalist_decisions"])
	GameState.architect_decisions = int(save_data["architect_decisions"])
	GameState.naturalist_ratio = float(save_data["naturalist_ratio"])
	GameState.europa_mission_authorised = bool(save_data["europa_mission_authorised"])
	GameState.europa_impact_year = float(save_data["europa_impact_year"])
	GameState.europa_impacted = bool(save_data["europa_impacted"])
	GameState.europa_life_confirmed = bool(save_data["europa_life_confirmed"])
	GameState.orrery_zoomed_planet = String(save_data["orrery_zoomed_planet"])
	EventBus.game_loaded.emit()


func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)


func delete_save() -> void:
	if not has_save():
		return

	var result: Error = DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PATH))
	if result != OK:
		push_warning("SaveManager: failed to delete save file at %s" % SAVE_PATH)
