import React, { useState, useMemo, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import {
  Search,
  Download,
  Edit2,
  X,
  Users,
  Award,
  TrendingUp,
  AlertCircle,
  UserPlus,
  UserMinus,
  Save,
  FolderOpen,
  RotateCcw,
} from "lucide-react";

// Importiere die initialen Daten aus der JSON-Datei
import initialDataImport from "../data/skillMatrix.json";

const SkillMatrixDashboard = () => {
  const [data, setData] = useState(() => {
    // Versuche zuerst aus localStorage zu laden
    const saved = localStorage.getItem("skillMatrixData");
    return saved ? JSON.parse(saved) : initialDataImport;
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPerson, setSelectedPerson] = useState("all");
  const [selectedSkillLevel, setSelectedSkillLevel] = useState("all");
  const [editMode, setEditMode] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState("");
  const [showDeletePerson, setShowDeletePerson] = useState(false);
  const [personToDelete, setPersonToDelete] = useState("");

  // Automatisch speichern bei Änderungen (optional)
  useEffect(() => {
    const autoSave = setTimeout(() => {
      localStorage.setItem("skillMatrixData", JSON.stringify(data));
    }, 2000); // Auto-save nach 2 Sekunden Inaktivität

    return () => clearTimeout(autoSave);
  }, [data]);

  const people = useMemo(() => {
    return Object.keys(data[0]).filter((key) => key !== "Themen & Tools");
  }, [data]);

  const skills = useMemo(() => {
    return data.map((row) => row["Themen & Tools"]);
  }, [data]);

  // KPI Berechnungen
  const kpis = useMemo(() => {
    const totalSkills = data.length;
    const totalPeople = people.length;

    let expertCount = 0;
    let advancedCount = 0;
    let beginnerCount = 0;
    let noSkillCount = 0;

    data.forEach((skill) => {
      people.forEach((person) => {
        const level = skill[person];
        if (level === 3) expertCount++;
        else if (level === 2) advancedCount++;
        else if (level === 1) beginnerCount++;
        else noSkillCount++;
      });
    });

    const criticalSkills = data.filter((skill) => {
      const experts = people.filter((p) => skill[p] === 3).length;
      return experts <= 1;
    }).length;

    return {
      totalSkills,
      totalPeople,
      expertCount,
      advancedCount,
      beginnerCount,
      criticalSkills,
      avgSkillLevel: (
        (expertCount * 3 + advancedCount * 2 + beginnerCount) /
        (totalSkills * totalPeople)
      ).toFixed(2),
    };
  }, [data, people]);

  // Skill Coverage Analyse
  const skillCoverage = useMemo(() => {
    return data
      .map((skill) => {
        const experts = people.filter((p) => skill[p] === 3).length;
        const advanced = people.filter((p) => skill[p] === 2).length;
        const beginners = people.filter((p) => skill[p] === 1).length;
        const none = people.filter((p) => skill[p] === 0).length;

        return {
          skill: skill["Themen & Tools"],
          Experten: experts,
          Fortgeschritten: advanced,
          Anfänger: beginners,
          "Keine Skills": none,
          coverage: (
            ((experts + advanced + beginners) / people.length) *
            100
          ).toFixed(0),
        };
      })
      .sort((a, b) => a.coverage - b.coverage);
  }, [data, people]);

  // Person Profile
  const personProfile = useMemo(() => {
    return people
      .map((person) => {
        const expertSkills = data.filter((skill) => skill[person] === 3).length;
        const advancedSkills = data.filter(
          (skill) => skill[person] === 2
        ).length;
        const beginnerSkills = data.filter(
          (skill) => skill[person] === 1
        ).length;
        const totalScore =
          expertSkills * 3 + advancedSkills * 2 + beginnerSkills;

        return {
          name: person,
          Experte: expertSkills,
          Fortgeschritten: advancedSkills,
          Anfänger: beginnerSkills,
          totalScore,
        };
      })
      .sort((a, b) => b.totalScore - a.totalScore);
  }, [data, people]);

  // Top Experten pro Skill
  const topExperts = useMemo(() => {
    return data.map((skill) => {
      const experts =
        people.filter((p) => skill[p] === 3).join(", ") || "Keine";

      const advanced =
        people.filter((p) => skill[p] === 2).join(", ") || "Keine";

      return {
        skill: skill["Themen & Tools"],
        experts,
        advanced,
        expertCount: people.filter((p) => skill[p] === 3).length,
      };
    });
  }, [data, people]);

  // Radar Chart Daten
  const radarData = useMemo(() => {
    if (selectedPerson === "all") return [];

    return data.map((skill) => ({
      skill:
        skill["Themen & Tools"].length > 15
          ? skill["Themen & Tools"].substring(0, 15) + "..."
          : skill["Themen & Tools"],
      value: skill[selectedPerson],
    }));
  }, [data, selectedPerson]);

  // Skill Distribution
  const skillDistribution = useMemo(() => {
    const dist = {
      "Experte (3)": 0,
      "Fortgeschritten (2)": 0,
      "Anfänger (1)": 0,
      "Keine (0)": 0,
    };

    data.forEach((skill) => {
      people.forEach((person) => {
        const level = skill[person];
        if (level === 3) dist["Experte (3)"]++;
        else if (level === 2) dist["Fortgeschritten (2)"]++;
        else if (level === 1) dist["Anfänger (1)"]++;
        else dist["Keine (0)"]++;
      });
    });

    return Object.entries(dist).map(([name, value]) => ({ name, value }));
  }, [data, people]);

  const handleCellEdit = (skillIndex, person, newValue) => {
    const updatedData = [...data];
    updatedData[skillIndex][person] = parseInt(newValue) || 0;
    setData(updatedData);
  };

  const exportData = () => {
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `skill_matrix_${
      new Date().toISOString().split("T")[0]
    }.json`;
    link.click();
  };

  const saveToLocalStorage = () => {
    localStorage.setItem("skillMatrixData", JSON.stringify(data));
    alert("✅ Daten erfolgreich im Browser gespeichert!");
  };

  const loadFromLocalStorage = () => {
    const saved = localStorage.getItem("skillMatrixData");
    if (saved) {
      setData(JSON.parse(saved));
      alert("✅ Daten erfolgreich geladen!");
    } else {
      alert("⚠️ Keine gespeicherten Daten gefunden!");
    }
  };

  const resetToDefault = () => {
    if (
      window.confirm(
        "⚠️ Alle Änderungen verwerfen und Originaldaten wiederherstellen?"
      )
    ) {
      setData(initialDataImport);
      localStorage.removeItem("skillMatrixData");
      alert("✅ Daten wurden zurückgesetzt!");
    }
  };

  const addPerson = () => {
    if (!newPersonName.trim()) {
      alert("Bitte geben Sie einen Namen ein!");
      return;
    }

    if (people.includes(newPersonName.trim())) {
      alert("Diese Person existiert bereits!");
      return;
    }

    const updatedData = data.map((skill) => ({
      ...skill,
      [newPersonName.trim()]: 0,
    }));

    setData(updatedData);
    setNewPersonName("");
    setShowAddPerson(false);
  };

  const deletePerson = () => {
    if (!personToDelete) {
      alert("Bitte wählen Sie eine Person aus!");
      return;
    }

    if (!window.confirm(`Möchten Sie ${personToDelete} wirklich löschen?`)) {
      return;
    }

    const updatedData = data.map((skill) => {
      const newSkill = { ...skill };
      delete newSkill[personToDelete];
      return newSkill;
    });

    setData(updatedData);
    setPersonToDelete("");
    setShowDeletePerson(false);

    if (selectedPerson === personToDelete) {
      setSelectedPerson("all");
    }
  };

  const filteredData = useMemo(() => {
    return data.filter((skill) =>
      skill["Themen & Tools"].toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-800">
                Skill Matrix Dashboard
              </h1>
              <p className="text-slate-600 mt-1">
                Team-Kompetenzen & Skill-Analyse
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={saveToLocalStorage}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition"
                title="Im Browser speichern"
              >
                <Save size={18} /> Speichern
              </button>
              <button
                onClick={loadFromLocalStorage}
                className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition"
                title="Aus Browser laden"
              >
                <FolderOpen size={18} /> Laden
              </button>
              <button
                onClick={resetToDefault}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition"
                title="Originaldaten wiederherstellen"
              >
                <RotateCcw size={18} /> Reset
              </button>
              <button
                onClick={exportData}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-lg transition"
                title="Als JSON exportieren"
              >
                <Download size={18} /> Export
              </button>
            </div>
          </div>

          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setShowAddPerson(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition"
            >
              <UserPlus size={18} /> Mitarbeiter +
            </button>
            <button
              onClick={() => setShowDeletePerson(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition"
            >
              <UserMinus size={18} /> Mitarbeiter -
            </button>
            <button
              onClick={() => setEditMode(!editMode)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                editMode
                  ? "bg-red-500 hover:bg-red-600 text-white"
                  : "bg-blue-500 hover:bg-blue-600 text-white"
              }`}
            >
              {editMode ? (
                <>
                  <X size={18} /> Bearbeiten beenden
                </>
              ) : (
                <>
                  <Edit2 size={18} /> Skills bearbeiten
                </>
              )}
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 border-b border-slate-200">
            {["overview", "skills", "people", "matrix"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 font-medium transition ${
                  activeTab === tab
                    ? "border-b-2 border-blue-500 text-blue-600"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                {tab === "overview" && "Übersicht"}
                {tab === "skills" && "Skills"}
                {tab === "people" && "Mitarbeiter"}
                {tab === "matrix" && "Matrix"}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm">Gesamt Skills</p>
                <p className="text-3xl font-bold text-slate-800 mt-1">
                  {kpis.totalSkills}
                </p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <Award className="text-blue-600" size={24} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm">Team-Größe</p>
                <p className="text-3xl font-bold text-slate-800 mt-1">
                  {kpis.totalPeople}
                </p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <Users className="text-green-600" size={24} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm">Experten-Skills</p>
                <p className="text-3xl font-bold text-slate-800 mt-1">
                  {kpis.expertCount}
                </p>
              </div>
              <div className="bg-amber-100 p-3 rounded-lg">
                <TrendingUp className="text-amber-600" size={24} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm">Kritische Skills</p>
                <p className="text-3xl font-bold text-slate-800 mt-1">
                  {kpis.criticalSkills}
                </p>
              </div>
              <div className="bg-red-100 p-3 rounded-lg">
                <AlertCircle className="text-red-600" size={24} />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">≤1 Experte</p>
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Skill Level Distribution */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">
                  Skill-Level Verteilung
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={skillDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name}: ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {skillDistribution.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Top Performers */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">
                  Top Skill-Träger
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={personProfile.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Experte" stackId="a" fill="#3b82f6" />
                    <Bar dataKey="Fortgeschritten" stackId="a" fill="#10b981" />
                    <Bar dataKey="Anfänger" stackId="a" fill="#f59e0b" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Skill Coverage */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">
                Skill Coverage Analyse
              </h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={skillCoverage} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="skill" type="category" width={150} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Experten" fill="#3b82f6" />
                  <Bar dataKey="Fortgeschritten" fill="#10b981" />
                  <Bar dataKey="Anfänger" fill="#f59e0b" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Skills Tab */}
        {activeTab === "skills" && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-4">
              <div className="relative">
                <Search
                  className="absolute left-3 top-3 text-slate-400"
                  size={20}
                />
                <input
                  type="text"
                  placeholder="Skills durchsuchen..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">
                      Skill
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">
                      Experten
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">
                      Fortgeschritten
                    </th>
                    <th className="text-center py-3 px-4 font-semibold text-slate-700">
                      Anzahl Experten
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {topExperts
                    .filter((item) =>
                      item.skill
                        .toLowerCase()
                        .includes(searchTerm.toLowerCase())
                    )
                    .map((item, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="py-3 px-4 font-medium">{item.skill}</td>
                        <td className="py-3 px-4 text-sm text-slate-600">
                          {item.experts}
                        </td>
                        <td className="py-3 px-4 text-sm text-slate-600">
                          {item.advanced}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                              item.expertCount === 0
                                ? "bg-red-100 text-red-700"
                                : item.expertCount === 1
                                ? "bg-amber-100 text-amber-700"
                                : "bg-green-100 text-green-700"
                            }`}
                          >
                            {item.expertCount}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* People Tab */}
        {activeTab === "people" && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Mitarbeiter auswählen
                </label>
                <select
                  value={selectedPerson}
                  onChange={(e) => setSelectedPerson(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">Alle anzeigen</option>
                  {people.map((person) => (
                    <option key={person} value={person}>
                      {person}
                    </option>
                  ))}
                </select>
              </div>

              {selectedPerson !== "all" && (
                <div className="mb-6">
                  <ResponsiveContainer width="100%" height={400}>
                    <RadarChart data={radarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="skill" />
                      <PolarRadiusAxis angle={90} domain={[0, 3]} />
                      <Radar
                        name={selectedPerson}
                        dataKey="value"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.6}
                      />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">
                Mitarbeiter-Ranking
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">
                        Rang
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">
                        Name
                      </th>
                      <th className="text-center py-3 px-4 font-semibold text-slate-700">
                        Experte
                      </th>
                      <th className="text-center py-3 px-4 font-semibold text-slate-700">
                        Fortgeschritten
                      </th>
                      <th className="text-center py-3 px-4 font-semibold text-slate-700">
                        Anfänger
                      </th>
                      <th className="text-center py-3 px-4 font-semibold text-slate-700">
                        Total Score
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {personProfile.map((person, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="py-3 px-4 font-bold text-slate-600">
                          #{idx + 1}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {person.name}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm font-medium">
                            {person.Experte}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2 py-1 bg-green-100 text-green-700 rounded text-sm font-medium">
                            {person.Fortgeschritten}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2 py-1 bg-amber-100 text-amber-700 rounded text-sm font-medium">
                            {person.Anfänger}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-3 py-1 bg-slate-800 text-white rounded-full text-sm font-bold">
                            {person.totalScore}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Matrix Tab */}
        {activeTab === "matrix" && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-4 flex gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-3 text-slate-400"
                    size={20}
                  />
                  <input
                    type="text"
                    placeholder="Skills durchsuchen..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div className="w-48">
                <select
                  value={selectedSkillLevel}
                  onChange={(e) => setSelectedSkillLevel(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">Alle Level</option>
                  <option value="3">Nur Experten (3)</option>
                  <option value="2">Fortgeschritten (2)</option>
                  <option value="1">Anfänger (1)</option>
                  <option value="0">Keine Skills (0)</option>
                </select>
              </div>
            </div>

            {editMode && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Bearbeitungsmodus aktiv:</strong> Ändern Sie die
                  Skill-Levels (0-3) und speichern Sie dann oben.
                </p>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="sticky left-0 bg-slate-100 py-3 px-4 text-left font-semibold text-slate-700 border border-slate-300 min-w-[200px]">
                      Skill / Person
                    </th>
                    {people.map((person) => (
                      <th
                        key={person}
                        className="py-3 px-2 text-center font-semibold text-slate-700 border border-slate-300 min-w-[80px]"
                      >
                        {person}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredData.map((skill, skillIdx) => (
                    <tr key={skillIdx} className="hover:bg-slate-50">
                      <td className="sticky left-0 bg-white py-2 px-4 font-medium text-slate-800 border border-slate-300">
                        {skill["Themen & Tools"]}
                      </td>
                      {people.map((person) => {
                        const value = skill[person];
                        const originalIndex = data.findIndex(
                          (s) => s["Themen & Tools"] === skill["Themen & Tools"]
                        );

                        if (
                          selectedSkillLevel !== "all" &&
                          value !== parseInt(selectedSkillLevel)
                        ) {
                          return (
                            <td
                              key={person}
                              className="py-2 px-2 text-center border border-slate-300 bg-slate-50"
                            >
                              <span className="text-slate-300">-</span>
                            </td>
                          );
                        }

                        return (
                          <td
                            key={person}
                            className="py-2 px-2 text-center border border-slate-300"
                          >
                            {editMode ? (
                              <input
                                type="number"
                                min="0"
                                max="3"
                                value={value}
                                onChange={(e) =>
                                  handleCellEdit(
                                    originalIndex,
                                    person,
                                    e.target.value
                                  )
                                }
                                className="w-12 h-8 text-center border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              />
                            ) : (
                              <span
                                className={`inline-block w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white ${
                                  value === 0
                                    ? "bg-slate-300"
                                    : value === 1
                                    ? "bg-amber-400"
                                    : value === 2
                                    ? "bg-green-500"
                                    : "bg-blue-600"
                                }`}
                              >
                                {value}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Legend */}
            <div className="mt-6 flex items-center justify-center gap-6">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-blue-600"></span>
                <span className="text-sm text-slate-700">Experte (3)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-green-500"></span>
                <span className="text-sm text-slate-700">
                  Fortgeschritten (2)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-400"></span>
                <span className="text-sm text-slate-700">Anfänger (1)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-slate-300"></span>
                <span className="text-sm text-slate-700">Keine (0)</span>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-semibold text-slate-800 mb-2">
                📊 Durchschnittlicher Skill-Level
              </h4>
              <p className="text-3xl font-bold text-blue-600">
                {kpis.avgSkillLevel}
              </p>
              <p className="text-sm text-slate-600 mt-1">
                von 3.0 möglichen Punkten
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-800 mb-2">
                ⚠️ Kritische Skills
              </h4>
              <p className="text-sm text-slate-600 mt-2">
                {kpis.criticalSkills} Skills haben nur 0-1 Experten und
                benötigen Aufmerksamkeit für Wissenstransfer und Training.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-800 mb-2">
                💡 Empfehlungen
              </h4>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Skill-Coverage verbessern</li>
                <li>• Cross-Training etablieren</li>
                <li>• Experten-Mentoring fördern</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Add Person Modal */}
        {showAddPerson && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-96">
              <h3 className="text-xl font-bold text-slate-800 mb-4">
                Neuen Mitarbeiter hinzufügen
              </h3>
              <input
                type="text"
                value={newPersonName}
                onChange={(e) => setNewPersonName(e.target.value)}
                placeholder="Name des Mitarbeiters"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-4"
                onKeyPress={(e) => e.key === "Enter" && addPerson()}
              />
              <p className="text-sm text-slate-600 mb-4">
                Der neue Mitarbeiter wird mit Skill-Level 0 für alle Skills
                angelegt.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={addPerson}
                  className="flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition"
                >
                  Hinzufügen
                </button>
                <button
                  onClick={() => {
                    setShowAddPerson(false);
                    setNewPersonName("");
                  }}
                  className="flex-1 px-4 py-2 bg-slate-300 hover:bg-slate-400 text-slate-800 rounded-lg transition"
                >
                  Abbrechen
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Person Modal */}
        {showDeletePerson && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-96">
              <h3 className="text-xl font-bold text-slate-800 mb-4">
                Mitarbeiter löschen
              </h3>
              <select
                value={personToDelete}
                onChange={(e) => setPersonToDelete(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-4"
              >
                <option value="">Mitarbeiter auswählen...</option>
                {people.map((person) => (
                  <option key={person} value={person}>
                    {person}
                  </option>
                ))}
              </select>
              <p className="text-sm text-red-600 mb-4">
                ⚠️ Achtung: Diese Aktion kann nicht rückgängig gemacht werden!
              </p>
              <div className="flex gap-3">
                <button
                  onClick={deletePerson}
                  className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition"
                >
                  Löschen
                </button>
                <button
                  onClick={() => {
                    setShowDeletePerson(false);
                    setPersonToDelete("");
                  }}
                  className="flex-1 px-4 py-2 bg-slate-300 hover:bg-slate-400 text-slate-800 rounded-lg transition"
                >
                  Abbrechen
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SkillMatrixDashboard;
