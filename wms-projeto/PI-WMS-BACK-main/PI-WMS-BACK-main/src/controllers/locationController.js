import * as locationService from "../services/locationService.js";

export async function getAll(req, res) {
  try {
    const locations = await locationService.getLocations();
    res.json(locations);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar localizações" });
  }
}

export async function create(req, res) {
  try {
    const newLocation = await locationService.createLocation(req.body);
    res.status(201).json(newLocation);
  } catch (error) {
    res.status(500).json({ error: "Erro ao criar localização" });
  }
}

export async function update(req, res) {
  try {
    const updatedLocation = await locationService.updateLocation(req.params.id, req.body);
    res.json(updatedLocation);
  } catch (error) {
    res.status(500).json({ error: "Erro ao atualizar localização" });
  }
}

export async function remove(req, res) {
  try {
    await locationService.deleteLocation(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Erro ao excluir localização" });
  }
}