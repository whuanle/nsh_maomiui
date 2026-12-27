import { withComponentStyles } from "./ui/design/component-styles";
import {
  DockArea as NativeDockArea,
  Carousel as NativeCarousel,
  CarouselContent as NativeCarouselContent,
  CarouselItem as NativeCarouselItem,
  CarouselNext as NativeCarouselNext,
  CarouselPrevious as NativeCarouselPrevious,
  CarouselPagination as NativeCarouselPagination,
  CarouselPaginationItem as NativeCarouselPaginationItem,
  ColorPicker as NativeColorPicker,
  ColorArea as NativeColorArea,
  ColorField as NativeColorField,
  ColorEyeDropper as NativeColorEyeDropper,
  ColorSlider as NativeColorSlider,
  ColorSwatch as NativeColorSwatch,
} from "nsh/base";
// Keep optional features and their native contracts separate from the core entry.

export const DockArea = withComponentStyles("DockArea", NativeDockArea,
  "groupClass", "tabBarClass", "tabClass", "contentClass", "dropIndicatorClass",
  "handleClass", "handleThumbClass", "dockClass", "drawerClass", "sheetClass", "backdropClass");
export const Carousel = withComponentStyles("Carousel", NativeCarousel);
export const CarouselContent = withComponentStyles("CarouselContent", NativeCarouselContent);
export const CarouselItem = withComponentStyles("CarouselItem", NativeCarouselItem);
export const CarouselNext = withComponentStyles("CarouselNext", NativeCarouselNext);
export const CarouselPrevious = withComponentStyles("CarouselPrevious", NativeCarouselPrevious);
export const CarouselPagination = withComponentStyles("CarouselPagination", NativeCarouselPagination,
  "indicatorClass");
export const CarouselPaginationItem = withComponentStyles("CarouselPaginationItem", NativeCarouselPaginationItem);
export const ColorPicker = withComponentStyles("ColorPicker", NativeColorPicker);
export const ColorArea = withComponentStyles("ColorArea", NativeColorArea, "panelClass", "thumbClass");
export const ColorField = withComponentStyles("ColorField", NativeColorField);
export const ColorEyeDropper = withComponentStyles("ColorEyeDropper", NativeColorEyeDropper);
export const ColorSlider = withComponentStyles("ColorSlider", NativeColorSlider, "trackClass", "thumbClass");
export const ColorSwatch = withComponentStyles("ColorSwatch", NativeColorSwatch);
export type {
  DockAreaProps, DockAreaRef, DockAreaLayout, DockPanel, DockPanelOptions, DockNode, DockTab,
  CarouselProps, CarouselContentProps, CarouselItemProps, CarouselNextProps, CarouselPreviousProps,
  CarouselPaginationProps, CarouselPaginationItemProps,
  ColorPickerProps, ColorAreaProps, ColorFieldProps, ColorEyeDropperProps, ColorSliderProps,
  ColorSwatchProps, ColorFormat, ColorSpace, ColorChannel,
} from "nsh/base";
