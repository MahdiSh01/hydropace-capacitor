import { DailyGoals, GlanceCodeFile, MaterialYouPalette } from '../types/hydropace';

export function generateGlanceFiles(
  goals: DailyGoals,
  palette: MaterialYouPalette
): GlanceCodeFile[] {
  const widgetKt = `package com.hydropace.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.datastore.preferences.core.Preferences
import androidx.glance.Button
import androidx.glance.ButtonDefaults
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.ImageProvider
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.components.CircleIconButton
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.currentState
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.state.PreferencesGlanceStateDefinition
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle

class HydroPaceWidget : GlanceAppWidget() {

    override val stateDefinition = PreferencesGlanceStateDefinition

    override val sizeMode = SizeMode.Responsive(
        setOf(COMPACT_SIZE, SQUARE_SIZE, STANDARD_SIZE)
    )

    companion object {
        private val COMPACT_SIZE = DpSize(250.dp, 64.dp)
        private val SQUARE_SIZE = DpSize(160.dp, 160.dp)
        private val STANDARD_SIZE = DpSize(270.dp, 148.dp)

        const val DEFAULT_HYDRATION_GOAL_ML = ${goals.hydrationGoalMl}
        const val DEFAULT_STEP_GOAL = ${goals.stepGoal}
        const val DEFAULT_QUICK_ADD_ML = ${goals.quickAddMl}
    }

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            // Inherits Android 12+ Material You Dynamic Color automatically
            // Fallback seed palette: ${palette.name} (${palette.seedHex})
            GlanceTheme {
                val prefs = currentState<Preferences>()
                val hydrationMl = prefs[HydrationKeys.CURRENT_ML] ?: 0
                val hydrationGoal = prefs[HydrationKeys.GOAL_ML] ?: DEFAULT_HYDRATION_GOAL_ML
                val steps = prefs[HydrationKeys.CURRENT_STEPS] ?: 0
                val stepGoal = prefs[HydrationKeys.STEP_GOAL] ?: DEFAULT_STEP_GOAL
                val quickAddMl = prefs[HydrationKeys.QUICK_ADD_ML] ?: DEFAULT_QUICK_ADD_ML
                val canUndo = (prefs[HydrationKeys.LAST_ADDED_ML] ?: 0) > 0

                val size = LocalSize.current
                when {
                    size.height < 100.dp -> CompactBarWidget(
                        hydrationMl, hydrationGoal, steps, stepGoal, quickAddMl, canUndo
                    )
                    size.width < 220.dp -> SquareTileWidget(
                        hydrationMl, hydrationGoal, steps, stepGoal, quickAddMl, canUndo
                    )
                    else -> StandardGlanceWidget(
                        hydrationMl, hydrationGoal, steps, stepGoal, quickAddMl, canUndo
                    )
                }
            }
        }
    }
}

@Composable
private fun StandardGlanceWidget(
    hydrationMl: Int,
    hydrationGoal: Int,
    steps: Int,
    stepGoal: Int,
    quickAddMl: Int,
    canUndo: Boolean
) {
    val waterProgress = (hydrationMl.toFloat() / hydrationGoal.coerceAtLeast(1)).coerceIn(0f, 1f)
    val stepProgress = (steps.toFloat() / stepGoal.coerceAtLeast(1)).coerceIn(0f, 1f)

    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .cornerRadius(28.dp)
            .background(GlanceTheme.colors.widgetBackground)
            .padding(16.dp)
    ) {
        // Header: Today's Hydration + Undo + Goal Settings
        Row(
            modifier = GlanceModifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = GlanceModifier.defaultWeight()) {
                Text(
                    text = "Hydration",
                    style = TextStyle(
                        color = GlanceTheme.colors.onSurfaceVariant,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium
                    )
                )
                Text(
                    text = "\${hydrationMl} / \${hydrationGoal} ml",
                    style = TextStyle(
                        color = GlanceTheme.colors.onSurface,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold
                    )
                )
            }

            if (canUndo) {
                CircleIconButton(
                    imageProvider = ImageProvider(R.drawable.ic_undo_24),
                    contentDescription = "Undo last intake",
                    backgroundColor = GlanceTheme.colors.secondaryContainer,
                    contentColor = GlanceTheme.colors.onSecondaryContainer,
                    onClick = actionRunCallback<UndoHydrationCallback>()
                )
                Spacer(modifier = GlanceModifier.width(6.dp))
            }

            CircleIconButton(
                imageProvider = ImageProvider(R.drawable.ic_tune_24),
                contentDescription = "Goal settings",
                backgroundColor = GlanceTheme.colors.secondaryContainer,
                contentColor = GlanceTheme.colors.onSecondaryContainer,
                onClick = actionRunCallback<OpenGoalSettingsCallback>()
            )
        }

        Spacer(modifier = GlanceModifier.height(10.dp))

        // Hydration Progress Bar
        LinearProgressIndicator(
            progress = waterProgress,
            modifier = GlanceModifier
                .fillMaxWidth()
                .height(8.dp)
                .cornerRadius(99.dp),
            color = GlanceTheme.colors.primary,
            backgroundColor = GlanceTheme.colors.primaryContainer
        )

        Spacer(modifier = GlanceModifier.height(12.dp))

        // Daily Step Goal Row + Bar
        Row(
            modifier = GlanceModifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Steps",
                style = TextStyle(
                    color = GlanceTheme.colors.onSurfaceVariant,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium
                )
            )
            Spacer(modifier = GlanceModifier.defaultWeight())
            Text(
                text = "\${"%,d".format(steps)} / \${"%,d".format(stepGoal)}",
                style = TextStyle(
                    color = GlanceTheme.colors.onSurface,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium
                )
            )
        }

        Spacer(modifier = GlanceModifier.height(6.dp))

        LinearProgressIndicator(
            progress = stepProgress,
            modifier = GlanceModifier
                .fillMaxWidth()
                .height(6.dp)
                .cornerRadius(99.dp),
            color = GlanceTheme.colors.tertiary,
            backgroundColor = GlanceTheme.colors.tertiaryContainer
        )

        Spacer(modifier = GlanceModifier.defaultWeight())

        // Prominent Quick +${goals.quickAddMl} ml Action
        Button(
            text = "+\${quickAddMl} ml",
            onClick = actionRunCallback<AddHydrationCallback>(),
            modifier = GlanceModifier
                .fillMaxWidth()
                .height(44.dp)
                .cornerRadius(22.dp),
            colors = ButtonDefaults.buttonColors(
                backgroundColor = GlanceTheme.colors.primary,
                contentColor = GlanceTheme.colors.onPrimary
            )
        )
    }
}

@Composable
private fun CompactBarWidget(
    hydrationMl: Int,
    hydrationGoal: Int,
    steps: Int,
    stepGoal: Int,
    quickAddMl: Int,
    canUndo: Boolean
) {
    val waterProgress = (hydrationMl.toFloat() / hydrationGoal.coerceAtLeast(1)).coerceIn(0f, 1f)
    val stepProgress = (steps.toFloat() / stepGoal.coerceAtLeast(1)).coerceIn(0f, 1f)

    Row(
        modifier = GlanceModifier
            .fillMaxSize()
            .cornerRadius(24.dp)
            .background(GlanceTheme.colors.widgetBackground)
            .padding(horizontal = 14.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = GlanceModifier.defaultWeight()) {
            Text(
                text = "\${hydrationMl} ml · \${"%,d".format(steps)} steps",
                style = TextStyle(
                    color = GlanceTheme.colors.onSurface,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold
                )
            )
            Spacer(modifier = GlanceModifier.height(6.dp))
            LinearProgressIndicator(
                progress = waterProgress,
                modifier = GlanceModifier.fillMaxWidth().height(5.dp).cornerRadius(99.dp),
                color = GlanceTheme.colors.primary,
                backgroundColor = GlanceTheme.colors.primaryContainer
            )
            Spacer(modifier = GlanceModifier.height(4.dp))
            LinearProgressIndicator(
                progress = stepProgress,
                modifier = GlanceModifier.fillMaxWidth().height(4.dp).cornerRadius(99.dp),
                color = GlanceTheme.colors.tertiary,
                backgroundColor = GlanceTheme.colors.tertiaryContainer
            )
        }
        Spacer(modifier = GlanceModifier.width(10.dp))
        Button(
            text = "+\${quickAddMl} ml",
            onClick = actionRunCallback<AddHydrationCallback>(),
            colors = ButtonDefaults.buttonColors(
                backgroundColor = GlanceTheme.colors.primary,
                contentColor = GlanceTheme.colors.onPrimary
            )
        )
    }
}

@Composable
private fun SquareTileWidget(
    hydrationMl: Int,
    hydrationGoal: Int,
    steps: Int,
    stepGoal: Int,
    quickAddMl: Int,
    canUndo: Boolean
) {
    val waterProgress = (hydrationMl.toFloat() / hydrationGoal.coerceAtLeast(1)).coerceIn(0f, 1f)
    val stepProgress = (steps.toFloat() / stepGoal.coerceAtLeast(1)).coerceIn(0f, 1f)

    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .cornerRadius(28.dp)
            .background(GlanceTheme.colors.widgetBackground)
            .padding(14.dp)
    ) {
        Text(
            text = "\${hydrationMl} ml",
            style = TextStyle(
                color = GlanceTheme.colors.onSurface,
                fontSize = 18.sp,
                fontWeight = FontWeight.Bold
            )
        )
        Spacer(modifier = GlanceModifier.height(6.dp))
        LinearProgressIndicator(
            progress = waterProgress,
            modifier = GlanceModifier.fillMaxWidth().height(6.dp).cornerRadius(99.dp),
            color = GlanceTheme.colors.primary,
            backgroundColor = GlanceTheme.colors.primaryContainer
        )
        Spacer(modifier = GlanceModifier.height(8.dp))
        Text(
            text = "\${"%,d".format(steps)} / \${"%,d".format(stepGoal)} steps",
            style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant, fontSize = 11.sp)
        )
        Spacer(modifier = GlanceModifier.height(4.dp))
        LinearProgressIndicator(
            progress = stepProgress,
            modifier = GlanceModifier.fillMaxWidth().height(5.dp).cornerRadius(99.dp),
            color = GlanceTheme.colors.tertiary,
            backgroundColor = GlanceTheme.colors.tertiaryContainer
        )
        Spacer(modifier = GlanceModifier.defaultWeight())
        Button(
            text = "+\${quickAddMl} ml",
            onClick = actionRunCallback<AddHydrationCallback>(),
            modifier = GlanceModifier.fillMaxWidth().height(40.dp).cornerRadius(20.dp),
            colors = ButtonDefaults.buttonColors(
                backgroundColor = GlanceTheme.colors.primary,
                contentColor = GlanceTheme.colors.onPrimary
            )
        )
    }
}
`;

  const actionsKt = `package com.hydropace.widget

import android.content.Context
import android.content.Intent
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.glance.GlanceId
import androidx.glance.action.ActionParameters
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.state.PreferencesGlanceStateDefinition

object HydrationKeys {
    val CURRENT_ML = intPreferencesKey("hydration_current_ml")
    val GOAL_ML = intPreferencesKey("hydration_goal_ml")
    val QUICK_ADD_ML = intPreferencesKey("hydration_quick_add_ml")
    val LAST_ADDED_ML = intPreferencesKey("hydration_last_added_ml")
    val CURRENT_STEPS = intPreferencesKey("daily_steps_current")
    val STEP_GOAL = intPreferencesKey("daily_steps_goal")
}

class AddHydrationCallback : ActionCallback {
    override suspend fun onAction(
        context: Context,
        glanceId: GlanceId,
        parameters: ActionParameters
    ) {
        updateAppWidgetState(context, PreferencesGlanceStateDefinition, glanceId) { prefs ->
            prefs.toMutablePreferences().apply {
                val quickAdd = this[HydrationKeys.QUICK_ADD_ML] ?: ${goals.quickAddMl}
                val current = this[HydrationKeys.CURRENT_ML] ?: 0
                this[HydrationKeys.CURRENT_ML] = current + quickAdd
                this[HydrationKeys.LAST_ADDED_ML] = quickAdd
            }
        }
        HydroPaceWidget().update(context, glanceId)
    }
}

class UndoHydrationCallback : ActionCallback {
    override suspend fun onAction(
        context: Context,
        glanceId: GlanceId,
        parameters: ActionParameters
    ) {
        updateAppWidgetState(context, PreferencesGlanceStateDefinition, glanceId) { prefs ->
            prefs.toMutablePreferences().apply {
                val lastAdded = this[HydrationKeys.LAST_ADDED_ML] ?: 0
                val current = this[HydrationKeys.CURRENT_ML] ?: 0
                if (lastAdded > 0) {
                    this[HydrationKeys.CURRENT_ML] = (current - lastAdded).coerceAtLeast(0)
                    this[HydrationKeys.LAST_ADDED_ML] = 0
                }
            }
        }
        HydroPaceWidget().update(context, glanceId)
    }
}

class OpenGoalSettingsCallback : ActionCallback {
    override suspend fun onAction(
        context: Context,
        glanceId: GlanceId,
        parameters: ActionParameters
    ) {
        val intent = Intent(context, GoalSettingsActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        context.startActivity(intent)
    }
}
`;

  const receiverKt = `package com.hydropace.widget

import android.content.Context
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.state.updateAppWidgetState
import androidx.glance.state.PreferencesGlanceStateDefinition

class HydroPaceReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = HydroPaceWidget()

    companion object {
        /**
         * Call from your Health Connect or Activity Recognition worker
         * whenever today's daily step count refreshes in the background.
         */
        suspend fun syncStepsToWidgets(context: Context, todaySteps: Int) {
            val manager = GlanceAppWidgetManager(context)
            val glanceIds = manager.getGlanceIds(HydroPaceWidget::class.java)
            glanceIds.forEach { glanceId ->
                updateAppWidgetState(context, PreferencesGlanceStateDefinition, glanceId) { prefs ->
                    prefs.toMutablePreferences().apply {
                        this[HydrationKeys.CURRENT_STEPS] = todaySteps
                    }
                }
                HydroPaceWidget().update(context, glanceId)
            }
        }
    }
}
`;

  const widgetXml = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:description="@string/hydropace_widget_description"
    android:minWidth="180dp"
    android:minHeight="110dp"
    android:minResizeWidth="110dp"
    android:minResizeHeight="56dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:maxResizeWidth="530dp"
    android:maxResizeHeight="260dp"
    android:resizeMode="horizontal|vertical"
    android:updatePeriodMillis="1800000"
    android:widgetCategory="home_screen"
    android:initialLayout="@layout/glance_default_loading_layout" />

<!--
  Required Gradle dependencies (app/build.gradle.kts):
    implementation("androidx.glance:glance-appwidget:1.1.1")
    implementation("androidx.glance:glance-material3:1.1.1")
    implementation("androidx.datastore:datastore-preferences:1.1.1")
-->
`;

  return [
    {
      id: 'widget',
      filename: 'HydroPaceWidget.kt',
      language: 'kotlin',
      pathHint: 'app/src/main/java/com/hydropace/widget/HydroPaceWidget.kt',
      description: 'Responsive Material 3 GlanceAppWidget supporting 4×2, 4×1, and 2×2 launcher grids.',
      content: widgetKt,
    },
    {
      id: 'actions',
      filename: 'HydrationActions.kt',
      language: 'kotlin',
      pathHint: 'app/src/main/java/com/hydropace/widget/HydrationActions.kt',
      description: 'DataStore state keys and ActionCallbacks for +800 ml quick tap, undo, and goal settings.',
      content: actionsKt,
    },
    {
      id: 'receiver',
      filename: 'HydroPaceReceiver.kt',
      language: 'kotlin',
      pathHint: 'app/src/main/java/com/hydropace/widget/HydroPaceReceiver.kt',
      description: 'GlanceAppWidgetReceiver and helper for pushing Health Connect step updates to widgets.',
      content: receiverKt,
    },
    {
      id: 'xml',
      filename: 'hydropace_widget_info.xml',
      language: 'xml',
      pathHint: 'app/src/main/res/xml/hydropace_widget_info.xml',
      description: 'Android launcher cell sizing, resize rules, and Glance Gradle dependency notes.',
      content: widgetXml,
    },
  ];
}

export function triggerTextDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
